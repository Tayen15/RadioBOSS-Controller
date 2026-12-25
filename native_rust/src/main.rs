#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

pub mod app;
pub mod events;
pub mod models;
pub mod services;
pub mod ui;
pub mod worker;

use eframe::egui;
use tokio::sync::mpsc;

use crate::app::{load_app_icon_data, RadioCasterApp};
use crate::events::{AppCommand, AppEvent};
use crate::services::audio_player::AudioPlayerService;
use crate::services::cache_service::CacheService;
use crate::services::db_service::DatabaseService;
use crate::services::mobile_hub::MobileHub;
use crate::services::radioboss_service::RadioBossService;
use crate::services::settings_service::SettingsService;
use crate::services::stream_server::{spawn_stream_server, StreamServerState};
use crate::services::telemetry_service::TelemetryService;
use crate::services::update_service::UpdateService;
use crate::services::ytdlp_service::YtDlpService;
use crate::services::ytmusic_service::YtMusicService;
use crate::worker::{spawn_backend_workers, BackendContext};

fn main() -> eframe::Result<()> {
    // Cap worker & blocking thread pools to keep idle RAM low on high-core CPUs.
    let rt = tokio::runtime::Builder::new_multi_thread()
        .worker_threads(2)
        .max_blocking_threads(4)
        .enable_all()
        .build()
        .expect("Failed to create Tokio runtime");

    let rt_handle = rt.handle().clone();
    let _guard = rt.enter();

    let db = DatabaseService::new().expect("Failed to initialize SQLite database");
    let settings = SettingsService::new(db.clone());
    let radioboss = RadioBossService::new();
    let ytmusic = YtMusicService::new();
    let ytdlp = YtDlpService::new();
    let cache = CacheService::new(db.clone(), ytdlp.clone());
    let telemetry = TelemetryService::new(db.clone(), settings.clone());
    let update = UpdateService::new();
    let audio = AudioPlayerService::new();
    let mobile_hub = MobileHub::new();

    let (cmd_tx, cmd_rx) = mpsc::unbounded_channel::<AppCommand>();
    let (evt_tx, evt_rx) = mpsc::unbounded_channel::<AppEvent>();

    // Start local/LAN Axum MP3 stream relay & Mobile Companion WebApp server (:8000)
    spawn_stream_server(StreamServerState {
        settings: settings.clone(),
        cache: cache.clone(),
        ytdlp: ytdlp.clone(),
        db: db.clone(),
        ytmusic: ytmusic.clone(),
        mobile_hub: mobile_hub.clone(),
        cmd_tx: cmd_tx.clone(),
    });

    let backend_ctx = BackendContext {
        db,
        settings,
        radioboss,
        ytmusic,
        ytdlp,
        cache,
        telemetry,
        update,
        audio: audio.clone(),
        mobile_hub: mobile_hub.clone(),
    };

    let mut viewport = egui::ViewportBuilder::default()
        .with_title("CastDeck")
        .with_decorations(false)
        .with_inner_size([1360.0, 860.0])
        .with_min_inner_size([1024.0, 680.0]);

    if let Some(icon) = load_app_icon_data() {
        viewport = viewport.with_icon(icon);
    }

    let native_options = eframe::NativeOptions {
        viewport,
        ..Default::default()
    };

    let res = eframe::run_native(
        "CastDeck",
        native_options,
        Box::new(move |cc| {
            let _enter = rt_handle.enter();
            spawn_backend_workers(backend_ctx, cmd_rx, evt_tx, cc.egui_ctx.clone());
            Ok(Box::new(RadioCasterApp::new(
                cc, cmd_tx, evt_rx, audio, mobile_hub,
            )))
        }),
    );
    drop(_guard);
    drop(rt);
    res
}
