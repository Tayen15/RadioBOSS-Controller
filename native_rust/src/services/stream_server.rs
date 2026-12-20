use std::collections::HashMap;
use std::io::Cursor;
use std::net::SocketAddr;
use std::pin::Pin;
use std::process::Stdio;
use std::sync::Arc;
use std::task::{Context, Poll};
use std::time::Duration;

use axum::body::Body;
use axum::extract::ws::{Message, WebSocket, WebSocketUpgrade};
use axum::extract::{Path as AxumPath, Query, State};
use axum::http::{header, HeaderMap, StatusCode};
use axum::response::{Html, IntoResponse};
use axum::routing::{get, post};
use axum::{Json, Router};
use serde::Deserialize;
use tokio::fs::File;
use tokio::io::{AsyncRead, AsyncReadExt, ReadBuf};
use tokio::process::Command;
use tokio::sync::mpsc::UnboundedSender;
use tokio_util::io::ReaderStream;

use crate::events::AppCommand;
use crate::models::radioboss::PlaybackAction;
use crate::models::track::TrackItem;
use crate::services::cache_service::CacheService;
use crate::services::db_service::DatabaseService;
use crate::services::mobile_hub::MobileHub;
use crate::services::settings_service::SettingsService;
use crate::services::ytdlp_service::YtDlpService;
use crate::services::ytmusic_service::YtMusicService;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x08000000;

const MOBILE_COMPANION_HTML: &str = include_str!("../../assets/mobile_companion.html");

#[derive(Clone)]
pub struct StreamServerState {
    pub settings: SettingsService,
    pub cache: CacheService,
    pub ytdlp: YtDlpService,
    pub db: DatabaseService,
    pub ytmusic: YtMusicService,
    pub mobile_hub: MobileHub,
    pub cmd_tx: UnboundedSender<AppCommand>,
}

/// Spawns lightweight Axum micro HTTP server (`0.0.0.0:{port}`) to serve `/api/stream/{video_id}.mp3`
/// to local or LAN RadioBOSS instances and host the CastDeck Mobile Companion WebApp (`/mobile`).
pub fn spawn_stream_server(state: StreamServerState) {
    let port = state.settings.get_config().server_port;
    let bind_port = if port == 0 { 8000 } else { port };
    let shared = Arc::new(state);

    tokio::spawn(async move {
        let app = Router::new()
            .route("/api/health", get(|| async { "OK" }))
            .route("/api/stream/{video_id}", get(stream_mp3_handler))
            .route("/mobile", get(mobile_webapp_handler))
            .route("/mobile/", get(mobile_webapp_handler))
            .route("/mobile/manifest.json", get(mobile_manifest_handler))
            .route("/mobile/icon.png", get(mobile_icon_handler))
            .route("/api/mobile/ws", get(mobile_ws_handler))
            .route("/api/mobile/state", get(mobile_state_handler))
            .route("/api/mobile/search", get(mobile_search_handler))
            .route("/api/mobile/queue", post(mobile_queue_handler))
            .route("/api/mobile/transport", post(mobile_transport_handler))
            .route("/api/mobile/sets", get(mobile_sets_handler))
            .route("/api/mobile/sets/{id}", get(mobile_set_items_handler))
            .route("/api/mobile/cue", get(mobile_cue_handler))
            .with_state(shared);

        let addr = SocketAddr::from(([0, 0, 0, 0], bind_port));
        match tokio::net::TcpListener::bind(addr).await {
            Ok(listener) => {
                let _ = axum::serve(listener, app).await;
            }
            Err(_) => {
                // Fallback if port 8000 is already occupied
                if let Ok(listener) = tokio::net::TcpListener::bind("0.0.0.0:0").await {
                    let _ = axum::serve(listener, app).await;
                }
            }
        }
    });
}

fn check_mobile_auth(
    state: &StreamServerState,
    params: &HashMap<String, String>,
) -> Result<crate::models::config::AppConfig, (StatusCode, &'static str)> {
    let cfg = state.settings.get_config();
    if !cfg.enable_mobile_companion {
        return Err((StatusCode::FORBIDDEN, "Mobile Companion dinonaktifkan"));
    }
    let token = params.get("token").map(|s| s.trim()).unwrap_or("");
    let expected = cfg.mobile_access_pin.trim();
    if !expected.is_empty() && token != expected {
        return Err((StatusCode::UNAUTHORIZED, "PIN tidak valid"));
    }
    Ok(cfg)
}

async fn mobile_webapp_handler() -> impl IntoResponse {
    Html(MOBILE_COMPANION_HTML)
}

async fn mobile_manifest_handler() -> impl IntoResponse {
    let manifest = serde_json::json!({
        "name": "CastDeck Mobile",
        "short_name": "CastDeck",
        "start_url": "/mobile",
        "display": "standalone",
        "background_color": "#09090B",
        "theme_color": "#09090B",
        "description": "Mobile Studio Companion untuk CastDeck",
        "icons": [
            {
                "src": "/mobile/icon.png",
                "sizes": "512x512",
                "type": "image/png",
                "purpose": "any maskable"
            }
        ]
    });
    let mut headers = HeaderMap::new();
    headers.insert(
        header::CONTENT_TYPE,
        "application/manifest+json".parse().unwrap(),
    );
    (StatusCode::OK, headers, manifest.to_string())
}

async fn mobile_icon_handler() -> impl IntoResponse {
    const LOGO_PNG: &[u8] = include_bytes!("../../assets/logo.png");
    let mut headers = HeaderMap::new();
    headers.insert(header::CONTENT_TYPE, "image/png".parse().unwrap());
    headers.insert(
        header::CACHE_CONTROL,
        "public, max-age=86400".parse().unwrap(),
    );
    (StatusCode::OK, headers, LOGO_PNG)
}

async fn mobile_ws_handler(
    ws: WebSocketUpgrade,
    State(state): State<Arc<StreamServerState>>,
    Query(params): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    if let Err(err) = check_mobile_auth(&state, &params) {
        return err.into_response();
    }
    ws.on_upgrade(move |socket| handle_mobile_socket(socket, state))
        .into_response()
}

async fn handle_mobile_socket(mut socket: WebSocket, state: Arc<StreamServerState>) {
    state.mobile_hub.client_connected();
    let mut rx = state.mobile_hub.subscribe();

    // Send immediate state snapshot
    let initial = state.mobile_hub.snapshot_json();
    if socket.send(Message::Text(initial.into())).await.is_err() {
        state.mobile_hub.client_disconnected();
        return;
    }

    loop {
        tokio::select! {
            recv = rx.recv() => {
                match recv {
                    Ok(payload) => {
                        if socket.send(Message::Text(payload.into())).await.is_err() {
                            break;
                        }
                    }
                    Err(tokio::sync::broadcast::error::RecvError::Lagged(_)) => {
                        let snap = state.mobile_hub.snapshot_json();
                        if socket.send(Message::Text(snap.into())).await.is_err() {
                            break;
                        }
                    }
                    Err(_) => break,
                }
            }
            incoming = socket.recv() => {
                match incoming {
                    Some(Ok(Message::Close(_))) | None => break,
                    Some(Ok(Message::Ping(p))) => {
                        if socket.send(Message::Pong(p)).await.is_err() {
                            break;
                        }
                    }
                    Some(Err(_)) => break,
                    _ => {}
                }
            }
        }
    }

    state.mobile_hub.client_disconnected();
}

async fn mobile_state_handler(
    State(state): State<Arc<StreamServerState>>,
    Query(params): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    if let Err(err) = check_mobile_auth(&state, &params) {
        return err.into_response();
    }
    Json(state.mobile_hub.get_snapshot()).into_response()
}

async fn mobile_search_handler(
    State(state): State<Arc<StreamServerState>>,
    Query(params): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    if let Err(err) = check_mobile_auth(&state, &params) {
        return err.into_response();
    }
    let q = params.get("q").cloned().unwrap_or_default();
    match state
        .ytmusic
        .search_songs_smart(&q, 15, &state.db)
        .await
    {
        Ok(tracks) => {
            for t in &tracks {
                state.ytdlp.store_track_meta(t);
            }
            Json(tracks).into_response()
        }
        Err(e) => (StatusCode::BAD_GATEWAY, e).into_response(),
    }
}

#[derive(Deserialize)]
struct MobileQueuePayload {
    track: TrackItem,
    #[serde(default = "default_queue_pos")]
    pos: i32,
}

fn default_queue_pos() -> i32 {
    -2
}

async fn mobile_queue_handler(
    State(state): State<Arc<StreamServerState>>,
    Query(params): Query<HashMap<String, String>>,
    Json(payload): Json<MobileQueuePayload>,
) -> impl IntoResponse {
    let cfg = match check_mobile_auth(&state, &params) {
        Ok(c) => c,
        Err(err) => return err.into_response(),
    };
    state.ytdlp.store_track_meta(&payload.track);
    let _ = state.cmd_tx.send(AppCommand::QueueTrack {
        track: payload.track,
        pos: payload.pos,
        use_cache: true,
        target_tab: cfg.target_playlist_tab,
        skip_repeat_check: false,
    });
    (StatusCode::OK, Json(serde_json::json!({ "ok": true }))).into_response()
}

#[derive(Deserialize)]
struct MobileTransportPayload {
    action: String,
}

async fn mobile_transport_handler(
    State(state): State<Arc<StreamServerState>>,
    Query(params): Query<HashMap<String, String>>,
    Json(payload): Json<MobileTransportPayload>,
) -> impl IntoResponse {
    let cfg = match check_mobile_auth(&state, &params) {
        Ok(c) => c,
        Err(err) => return err.into_response(),
    };
    if !cfg.mobile_allow_transport {
        return (
            StatusCode::FORBIDDEN,
            "Kontrol transport dinonaktifkan untuk Mobile Companion",
        )
            .into_response();
    }
    let act = match payload.action.to_lowercase().as_str() {
        "play" => PlaybackAction::Play,
        "pause" => PlaybackAction::Pause,
        "next" => PlaybackAction::Next,
        "stop" => PlaybackAction::Stop,
        _ => return (StatusCode::BAD_REQUEST, "Aksi tidak dikenali").into_response(),
    };
    let _ = state.cmd_tx.send(AppCommand::PlaybackControl(act));
    (StatusCode::OK, Json(serde_json::json!({ "ok": true }))).into_response()
}

async fn mobile_sets_handler(
    State(state): State<Arc<StreamServerState>>,
    Query(params): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    if let Err(err) = check_mobile_auth(&state, &params) {
        return err.into_response();
    }
    let sets = state.db.get_playlist_sets();
    Json(sets).into_response()
}

async fn mobile_set_items_handler(
    State(state): State<Arc<StreamServerState>>,
    AxumPath(id): AxumPath<String>,
    Query(params): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    if let Err(err) = check_mobile_auth(&state, &params) {
        return err.into_response();
    }
    let items = state.db.get_playlist_set_items(&id);
    Json(items).into_response()
}

async fn mobile_cue_handler(
    State(state): State<Arc<StreamServerState>>,
    Query(params): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    if let Err(err) = check_mobile_auth(&state, &params) {
        return err.into_response();
    }
    let raw_vid = params.get("video_id").cloned().unwrap_or_default();
    let raw_title = params.get("title").cloned().unwrap_or_default();
    let trimmed = raw_title
        .trim()
        .trim_end_matches(".mp3")
        .trim();

    if trimmed.is_empty() && raw_vid.trim().is_empty() {
        return (StatusCode::BAD_REQUEST, "Judul lagu kosong").into_response();
    }

    let (video_id, track_opt) = if !raw_vid.trim().is_empty() {
        let vid = raw_vid.trim().to_string();
        let track = state
            .ytmusic
            .search_songs_smart(trimmed, 1, &state.db)
            .await
            .ok()
            .and_then(|mut v| v.drain(..).find(|t| t.video_id == vid));
        (vid, track)
    } else {
        // Try finding matching track via smart search to get video_id + metadata
        let maybe_track = state
            .ytmusic
            .search_songs_smart(trimmed, 1, &state.db)
            .await
            .ok()
            .and_then(|mut v| if v.is_empty() { None } else { Some(v.remove(0)) });

        if let Some(t) = maybe_track {
            (t.video_id.clone(), Some(t))
        } else {
            let split_sep = if trimmed.contains(" – ") {
                " – "
            } else {
                " - "
            };
            let parts: Vec<&str> = trimmed.splitn(2, split_sep).collect();
            let (artist, title) = if parts.len() == 2 {
                (parts[0].trim().to_string(), parts[1].trim().to_string())
            } else {
                ("Radio".to_string(), trimmed.to_string())
            };
            (
                String::new(),
                Some(TrackItem {
                    video_id: String::new(),
                    title,
                    artists: vec![artist],
                    album: None,
                    duration_seconds: None,
                    duration_formatted: Some("00:00".to_string()),
                    thumbnail_url: None,
                    url: String::new(),
                    year: None,
                    genre: None,
                }),
            )
        }
    };

    let res = state
        .ytmusic
        .get_lyrics_and_talking_points(&video_id, track_opt.as_ref(), &state.db)
        .await;
    Json(res).into_response()
}

struct PrefixedReader<R> {
    prefix: Option<Cursor<Vec<u8>>>,
    inner: R,
}

impl<R: AsyncRead + Unpin> AsyncRead for PrefixedReader<R> {
    fn poll_read(
        mut self: Pin<&mut Self>,
        cx: &mut Context<'_>,
        buf: &mut ReadBuf<'_>,
    ) -> Poll<std::io::Result<()>> {
        if let Some(ref mut cur) = self.prefix {
            let pos = cur.position() as usize;
            let slice = &cur.get_ref()[pos..];
            if !slice.is_empty() {
                let to_copy = slice.len().min(buf.remaining());
                buf.put_slice(&slice[..to_copy]);
                cur.set_position((pos + to_copy) as u64);
                if cur.position() as usize >= cur.get_ref().len() {
                    self.prefix = None;
                }
                return Poll::Ready(Ok(()));
            }
            self.prefix = None;
        }
        Pin::new(&mut self.inner).poll_read(cx, buf)
    }
}

async fn stream_mp3_handler(
    State(state): State<Arc<StreamServerState>>,
    AxumPath(video_id_param): AxumPath<String>,
    Query(params): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    let clean_id = video_id_param.trim_end_matches(".mp3").trim().to_string();
    let cfg = state.settings.get_config();
    let is_preview = matches!(
        params.get("preview").map(|s| s.as_str()),
        Some("1" | "true" | "yes")
    );

    // 1. Serve directly from disk cache if already transcoded
    if let Some(cached_path) = state.cache.get_cached_file_by_id(&cfg, &clean_id) {
        if let Ok(file) = File::open(&cached_path).await {
            let file_len = file.metadata().await.map(|m| m.len()).ok();
            let stream = ReaderStream::new(file);
            let mut headers = HeaderMap::new();
            headers.insert(header::CONTENT_TYPE, "audio/mpeg".parse().unwrap());
            if let Some(len) = file_len {
                if let Ok(val) = len.to_string().parse() {
                    headers.insert(header::CONTENT_LENGTH, val);
                }
            }
            return (StatusCode::OK, headers, Body::from_stream(stream)).into_response();
        }
    }

    // 2. Real-time piped transcode: yt-dlp (-o -) -> ffmpeg (-i pipe:0 -> pipe:1)
    // Piping yt-dlp directly avoids 403 Forbidden from googlevideo when ffmpeg lacks YouTube client headers.
    let ytdlp_bin = YtDlpService::find_ytdlp_binary();
    let target_url = YtDlpService::sanitize_youtube_url(&clean_id);
    let cookie = YtDlpService::find_optional_cookiefile();

    let mut yt_cmd = Command::new(&ytdlp_bin);
    #[cfg(target_os = "windows")]
    yt_cmd.creation_flags(CREATE_NO_WINDOW);
    yt_cmd
        .args([
            "-f",
            "bestaudio[ext=m4a]/bestaudio[acodec=aac]/bestaudio/best",
            "--no-warnings",
            "--no-playlist",
            "--no-check-certificates",
            "-o",
            "-",
        ])
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .kill_on_drop(true);
    if let Some(ref cpath) = cookie {
        yt_cmd.args(["--cookies", cpath]);
    }
    yt_cmd.arg(&target_url);

    let mut yt_child = match yt_cmd.spawn() {
        Ok(c) => c,
        Err(e) => {
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("yt-dlp error: {e}"),
            )
                .into_response();
        }
    };

    let Some(yt_stdout) = yt_child.stdout.take() else {
        let _ = yt_child.kill().await;
        return (StatusCode::INTERNAL_SERVER_ERROR, "yt-dlp pipe error").into_response();
    };
    let Ok(ff_stdin): Result<Stdio, _> = yt_stdout.try_into() else {
        let _ = yt_child.kill().await;
        return (StatusCode::INTERNAL_SERVER_ERROR, "Pipe conversion error").into_response();
    };

    let ffmpeg_bin = CacheService::find_ffmpeg_binary();
    let bitrate = if is_preview {
        "128k".to_string()
    } else if cfg.audio_quality.ends_with('k') {
        cfg.audio_quality.clone()
    } else if cfg.audio_quality.is_empty() {
        "320k".to_string()
    } else {
        format!("{}k", cfg.audio_quality)
    };

    let mut ff_cmd = Command::new(&ffmpeg_bin);
    #[cfg(target_os = "windows")]
    ff_cmd.creation_flags(CREATE_NO_WINDOW);

    ff_cmd
        .args([
            "-i",
            "pipe:0",
            "-vn",
            "-c:a",
            "libmp3lame",
            "-b:a",
            &bitrate,
            "-f",
            "mp3",
            "pipe:1",
        ])
        .stdin(ff_stdin)
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .kill_on_drop(true);

    let mut ff_child = match ff_cmd.spawn() {
        Ok(c) => c,
        Err(e) => {
            let _ = yt_child.kill().await;
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("FFmpeg error: {e}"),
            )
                .into_response();
        }
    };

    let Some(mut ff_stdout) = ff_child.stdout.take() else {
        let _ = ff_child.kill().await;
        let _ = yt_child.kill().await;
        return (StatusCode::INTERNAL_SERVER_ERROR, "FFmpeg pipe error").into_response();
    };

    // Wait for first audio bytes before sending 200 OK so failures return a real HTTP error
    let mut first_buf = vec![0u8; 8192];
    let first_read = tokio::time::timeout(Duration::from_secs(25), ff_stdout.read(&mut first_buf)).await;
    let n = match first_read {
        Ok(Ok(n)) if n > 0 => n,
        _ => {
            let _ = ff_child.kill().await;
            let _ = yt_child.kill().await;
            return (
                StatusCode::BAD_GATEWAY,
                "Gagal memuat stream audio dari sumber",
            )
                .into_response();
        }
    };
    first_buf.truncate(n);

    // Keep child processes alive until FFmpeg finishes, then clean up yt-dlp
    tokio::spawn(async move {
        let _ = ff_child.wait().await;
        let _ = yt_child.kill().await;
        let _ = yt_child.wait().await;
    });

    let prefixed = PrefixedReader {
        prefix: Some(Cursor::new(first_buf)),
        inner: ff_stdout,
    };
    let stream = ReaderStream::new(prefixed);
    let mut headers = HeaderMap::new();
    headers.insert(header::CONTENT_TYPE, "audio/mpeg".parse().unwrap());
    (StatusCode::OK, headers, Body::from_stream(stream)).into_response()
}
