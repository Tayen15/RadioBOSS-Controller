use std::collections::{HashMap, HashSet};
use std::sync::Arc;

use eframe::egui::{self, ScrollArea, TextureHandle};
use tokio::sync::mpsc::{UnboundedReceiver, UnboundedSender};

use crate::events::{AppCommand, AppEvent};
use crate::models::casterhub::{
    CasterHubChartTrack, CasterHubCrowdMetadata, CasterHubListenerRequest, CasterHubSessionStats,
};
use crate::models::config::AppConfig;
use crate::models::radioboss::{PlaylistItem, RadioBossStatus};
use crate::models::system::{SystemSpecs, UpdateCheckResult, UpdateDownloadStatus};
use crate::models::track::{
    CacheStats, CachedTrackItem, DjArtistStat, HistoryItem, LyricsResponse, PlaylistSet,
    PlaylistSetItem, TrackItem,
};
use crate::models::APP_VERSION;
use crate::services::audio_player::AudioPlayerService;
use crate::services::mobile_hub::MobileHub;
use crate::ui::theme::{
    configure_studio_theme, mono_text, BORDER_COLOR, CHASSIS_BG, TEXT_MUTED, TEXT_SECONDARY,
};
use crate::ui::toast::{render_toasts, ToastItem};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CatalogMainTab {
    Recommendations,
    PlaylistSets,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RecSubTab {
    UpNext,
    Artist,
    GlobalCharts,
    ListenerInbox,
    DjTopChart,
    DjSmartRotation,
    Moods,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum QueueMonitorTab {
    Playlist,
    History,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SettingsTab {
    Connection,
    Broadcast,
    Storage,
    CasterHub,
    MobileRemote,
    System,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum LyricsModalTab {
    CueSheet,
    Lyrics,
}

#[derive(Debug, Clone)]
pub struct PendingConfirmRepeat {
    pub track: TrackItem,
    pub pos: i32,
    pub target_tab: String,
    pub reason: String,
}

pub struct RadioCasterApp {
    pub cmd_tx: UnboundedSender<AppCommand>,
    pub evt_rx: UnboundedReceiver<AppEvent>,
    pub audio: AudioPlayerService,
    pub mobile_hub: MobileHub,
    pub lan_ip: String,

    // Connection & RadioBOSS State
    pub config: AppConfig,
    pub draft_config: AppConfig,
    pub rb_status: RadioBossStatus,
    pub playlist_tracks: Vec<PlaylistItem>,
    pub available_tabs: Vec<String>,
    pub active_tab: String,
    pub is_tabs_synced: bool,

    // Live Cast Title inline editor
    pub is_editing_cast_title: bool,
    pub cast_title_input: String,

    // Discovery & Omnibox
    pub omnibox_input: String,
    pub last_search_query: String,
    pub search_results: Vec<TrackItem>,
    pub selected_track: Option<TrackItem>,
    pub edit_title: String,
    pub edit_artist: String,
    pub use_studio_cache: bool,
    pub crowd_meta_cache: HashMap<String, CasterHubCrowdMetadata>,

    // Catalog & Recommendations
    pub catalog_tab: CatalogMainTab,
    pub rec_sub_tab: RecSubTab,
    pub recommendations: Vec<TrackItem>,
    pub artist_tracks: Vec<TrackItem>,
    pub mood_tracks: Vec<TrackItem>,
    pub selected_mood_id: String,
    pub casterhub_category: String,
    pub casterhub_charts: Vec<CasterHubChartTrack>,
    pub listener_requests: Vec<CasterHubListenerRequest>,
    pub dj_chart: Vec<CachedTrackItem>,
    pub dj_top_artists: Vec<DjArtistStat>,
    pub dj_rotation_ready: Vec<CachedTrackItem>,
    pub dj_affinity_recs: Vec<TrackItem>,

    // Playlist Sets (SQLite)
    pub playlist_sets: Vec<PlaylistSet>,
    pub active_set_id: Option<String>,
    pub active_set_items: Vec<PlaylistSetItem>,
    pub new_set_name: String,
    pub new_set_desc: String,
    pub import_playlist_url: String,
    pub set_filter_query: String,
    pub show_create_set_form: bool,
    pub add_to_set_picker_track: Option<TrackItem>,

    // Queue Monitor & History
    pub queue_tab: QueueMonitorTab,
    pub history: Vec<HistoryItem>,
    pub cached_video_ids: HashSet<String>,

    // Telemetry & System
    pub session_stats: CasterHubSessionStats,
    pub station_hash: String,
    pub cache_stats: CacheStats,
    pub cached_tracks_list: Vec<CachedTrackItem>,
    pub system_specs: Option<SystemSpecs>,
    pub ping_result: Option<(bool, String)>,

    // Modals & Overlays
    pub is_settings_open: bool,
    pub is_onboarding_open: bool,
    pub onboarding_step: u8,
    pub onboarding_checked: bool,
    pub is_mini_mode: bool,
    pub saved_full_size: egui::Vec2,
    pub settings_tab: SettingsTab,
    pub show_rb_password: bool,
    pub is_lyrics_open: bool,
    pub lyrics_modal_tab: LyricsModalTab,
    pub lyrics_data: Option<LyricsResponse>,
    pub is_update_open: bool,
    pub update_check: Option<UpdateCheckResult>,
    pub update_dl_status: UpdateDownloadStatus,
    pub pending_repeat: Option<PendingConfirmRepeat>,
    pub toasts: Vec<ToastItem>,
    pub loading_keys: HashSet<String>,
    pub logo_texture: Option<TextureHandle>,
    pub last_seed_video_id: Option<String>,
    pub last_seed_artist: Option<String>,
}

impl RadioCasterApp {
    pub fn new(
        cc: &eframe::CreationContext<'_>,
        cmd_tx: UnboundedSender<AppCommand>,
        evt_rx: UnboundedReceiver<AppEvent>,
        audio: AudioPlayerService,
        mobile_hub: MobileHub,
    ) -> Self {
        configure_studio_theme(&cc.egui_ctx);
        egui_extras::install_image_loaders(&cc.egui_ctx);

        let logo_texture = load_logo_texture(&cc.egui_ctx);
        let lan_ip = MobileHub::get_local_lan_ip();

        // Kick off initial mood & global chart data immediately
        let _ = cmd_tx.send(AppCommand::LoadMoodTracks(
            "indonesia pop hits upbeat semangat".to_string(),
        ));
        let _ = cmd_tx.send(AppCommand::LoadDjLocalStats);

        Self {
            cmd_tx,
            evt_rx,
            audio,
            mobile_hub,
            lan_ip,
            config: AppConfig::default(),
            draft_config: AppConfig::default(),
            rb_status: RadioBossStatus::default(),
            playlist_tracks: Vec::new(),
            available_tabs: vec!["Playlist 1".to_string()],
            active_tab: String::new(),
            is_tabs_synced: false,
            is_editing_cast_title: false,
            cast_title_input: String::new(),
            omnibox_input: String::new(),
            last_search_query: String::new(),
            search_results: Vec::new(),
            selected_track: None,
            edit_title: String::new(),
            edit_artist: String::new(),
            use_studio_cache: true,
            crowd_meta_cache: HashMap::new(),
            catalog_tab: CatalogMainTab::Recommendations,
            rec_sub_tab: RecSubTab::UpNext,
            recommendations: Vec::new(),
            artist_tracks: Vec::new(),
            mood_tracks: Vec::new(),
            selected_mood_id: "morning".to_string(),
            casterhub_category: "top50".to_string(),
            casterhub_charts: Vec::new(),
            listener_requests: Vec::new(),
            dj_chart: Vec::new(),
            dj_top_artists: Vec::new(),
            dj_rotation_ready: Vec::new(),
            dj_affinity_recs: Vec::new(),
            playlist_sets: Vec::new(),
            active_set_id: None,
            active_set_items: Vec::new(),
            new_set_name: String::new(),
            new_set_desc: String::new(),
            import_playlist_url: String::new(),
            set_filter_query: String::new(),
            show_create_set_form: false,
            add_to_set_picker_track: None,
            queue_tab: QueueMonitorTab::Playlist,
            history: Vec::new(),
            cached_video_ids: HashSet::new(),
            session_stats: CasterHubSessionStats::default(),
            station_hash: String::new(),
            cache_stats: CacheStats::default(),
            cached_tracks_list: Vec::new(),
            system_specs: None,
            ping_result: None,
            is_settings_open: false,
            is_onboarding_open: false,
            onboarding_step: 0,
            onboarding_checked: false,
            is_mini_mode: false,
            saved_full_size: egui::vec2(1360.0, 860.0),
            settings_tab: SettingsTab::Connection,
            show_rb_password: false,
            is_lyrics_open: false,
            lyrics_modal_tab: LyricsModalTab::CueSheet,
            lyrics_data: None,
            is_update_open: false,
            update_check: None,
            update_dl_status: UpdateDownloadStatus::default(),
            pending_repeat: None,
            toasts: Vec::new(),
            loading_keys: HashSet::new(),
            logo_texture,
            last_seed_video_id: None,
            last_seed_artist: None,
        }
    }

    pub fn is_loading(&self, key: &str) -> bool {
        self.loading_keys.contains(key)
    }

    pub fn send_cmd(&self, cmd: AppCommand) {
        let _ = self.cmd_tx.send(cmd);
    }

    pub fn select_track(&mut self, track: TrackItem) {
        self.edit_title = track.title.clone();
        self.edit_artist = track.artists_joined();
        let vid = track.video_id.clone();
        let artist = track.primary_artist().to_string();

        if self.audio.get_state().active_video_id.as_deref() != Some(&vid) {
            self.audio.stop();
        }
        self.selected_track = Some(track.clone());

        if self.last_seed_video_id.as_deref() != Some(&vid) {
            self.last_seed_video_id = Some(vid);
            self.send_cmd(AppCommand::LoadRecommendations(track.video_id.clone()));
            if self.config.enable_crowd_metadata {
                self.send_cmd(AppCommand::FetchCrowdCleanMetadata(track.clone()));
            }
        }

        if !artist.is_empty()
            && artist != "Unknown Artist"
            && self.last_seed_artist.as_deref() != Some(&artist)
        {
            self.last_seed_artist = Some(artist.clone());
            self.send_cmd(AppCommand::LoadArtistTracks(artist));
        }
    }

    pub fn toggle_mini_mode(&mut self, ctx: &egui::Context) {
        if !self.is_mini_mode {
            let cur = ctx.content_rect().size();
            if cur.x >= 900.0 && cur.y >= 550.0 {
                self.saved_full_size = cur;
            }
            self.is_mini_mode = true;
            ctx.send_viewport_cmd(egui::ViewportCommand::Maximized(false));
            ctx.send_viewport_cmd(egui::ViewportCommand::MinInnerSize(egui::vec2(440.0, 164.0)));
            ctx.send_viewport_cmd(egui::ViewportCommand::InnerSize(egui::vec2(468.0, 174.0)));
            ctx.send_viewport_cmd(egui::ViewportCommand::WindowLevel(
                egui::WindowLevel::AlwaysOnTop,
            ));
        } else {
            self.is_mini_mode = false;
            ctx.send_viewport_cmd(egui::ViewportCommand::WindowLevel(
                egui::WindowLevel::Normal,
            ));
            ctx.send_viewport_cmd(egui::ViewportCommand::MinInnerSize(egui::vec2(1024.0, 680.0)));
            ctx.send_viewport_cmd(egui::ViewportCommand::InnerSize(self.saved_full_size));
        }
    }

    fn handle_global_shortcuts(&mut self, ctx: &egui::Context) {
        let toggle_mini =
            ctx.input_mut(|i| i.consume_key(egui::Modifiers::COMMAND, egui::Key::M));
        if toggle_mini {
            self.toggle_mini_mode(ctx);
        }
        let focus_search = ctx.input_mut(|i| {
            i.consume_key(egui::Modifiers::COMMAND, egui::Key::F)
                || i.consume_key(egui::Modifiers::COMMAND, egui::Key::K)
        });
        if focus_search {
            ctx.data_mut(|d| d.insert_temp(egui::Id::unique("rcb_focus_omnibox"), true));
        }

        let toggle_settings =
            ctx.input_mut(|i| i.consume_key(egui::Modifiers::COMMAND, egui::Key::Comma));
        if toggle_settings {
            if self.is_settings_open {
                self.is_settings_open = false;
            } else {
                self.draft_config = self.config.clone();
                self.ping_result = None;
                self.is_settings_open = true;
                self.send_cmd(AppCommand::RefreshCacheStats);
            }
        }

        if !ctx.egui_wants_keyboard_input()
            && ctx.input_mut(|i| i.consume_key(egui::Modifiers::NONE, egui::Key::Space))
            && self.audio.get_state().active_video_id.is_some()
        {
            self.audio.toggle_pause();
        }
    }

    fn process_events(&mut self) {
        while let Ok(evt) = self.evt_rx.try_recv() {
            match evt {
                AppEvent::StatusUpdated { status } => {
                    self.rb_status = status;
                }
                AppEvent::PlaylistUpdated { tracks } => {
                    self.playlist_tracks = tracks;
                }
                AppEvent::TabsUpdated { tabs, notify: _ } => {
                    if !tabs.available_tabs.is_empty() {
                        self.available_tabs = tabs.available_tabs.clone();
                    }
                    self.is_tabs_synced = tabs.is_synced;
                    if self.active_tab.is_empty() && !tabs.active_tab.is_empty() {
                        // keep auto mode or reflect synced active
                    }
                }
                AppEvent::SearchResults { results } => {
                    self.search_results = results;
                }
                AppEvent::UrlResolved {
                    track,
                    queued_playlist_tracks,
                } => {
                    if let Some(pl_tracks) = queued_playlist_tracks {
                        self.search_results = pl_tracks.clone();
                    }
                    self.select_track(track);
                }
                AppEvent::RecommendationsLoaded(tracks) => {
                    self.recommendations = tracks;
                }
                AppEvent::ArtistTracksLoaded(tracks) => {
                    self.artist_tracks = tracks;
                }
                AppEvent::MoodTracksLoaded(tracks) => {
                    self.mood_tracks = tracks;
                }
                AppEvent::CasterHubChartsLoaded(tracks) => {
                    self.casterhub_charts = tracks;
                }
                AppEvent::ListenerRequestsLoaded(reqs) => {
                    self.listener_requests = reqs;
                }
                AppEvent::DjLocalStatsLoaded {
                    chart,
                    top_artists,
                    rotation_ready,
                    affinity_recs,
                } => {
                    self.dj_chart = chart;
                    self.dj_top_artists = top_artists;
                    self.dj_rotation_ready = rotation_ready;
                    self.dj_affinity_recs = affinity_recs;
                }
                AppEvent::PlaylistSetsLoaded(sets) => {
                    self.playlist_sets = sets;
                    if self.active_set_id.is_none() {
                        if let Some(first) = self.playlist_sets.first() {
                            self.active_set_id = Some(first.id.clone());
                            self.send_cmd(AppCommand::LoadPlaylistSetItems(first.id.clone()));
                        }
                    }
                }
                AppEvent::PlaylistSetItemsLoaded { set_id, items } => {
                    if self.active_set_id.as_deref() == Some(&set_id) {
                        self.active_set_items = items;
                    }
                }
                AppEvent::HistoryLoaded(hist) => {
                    self.history = hist;
                }
                AppEvent::ConfigUpdated(cfg) => {
                    self.active_tab = cfg.target_playlist_tab.clone();
                    if !cfg.available_playlist_tabs.is_empty() && !self.is_tabs_synced {
                        self.available_tabs = cfg.available_playlist_tabs.clone();
                    }
                    if !self.onboarding_checked {
                        self.onboarding_checked = true;
                        if !cfg.has_completed_onboarding {
                            self.is_onboarding_open = true;
                            self.onboarding_step = 0;
                        }
                    }
                    self.config = cfg.clone();
                    if !self.is_settings_open {
                        self.draft_config = cfg;
                    }
                }
                AppEvent::PingResult { connected, message } => {
                    self.ping_result = Some((connected, message));
                }
                AppEvent::CacheStatsUpdated {
                    stats,
                    cached_tracks,
                } => {
                    self.cache_stats = stats;
                    self.cached_tracks_list = cached_tracks;
                }
                AppEvent::SystemSpecsLoaded(specs) => {
                    self.system_specs = Some(specs);
                }
                AppEvent::CachedIdsUpdated(ids) => {
                    self.cached_video_ids = ids;
                }
                AppEvent::LyricsLoaded(res) => {
                    self.lyrics_data = Some(res);
                    self.is_lyrics_open = true;
                }
                AppEvent::CrowdMetadataLoaded { video_id, metadata } => {
                    if let Some(meta) = metadata {
                        self.crowd_meta_cache.insert(video_id, meta);
                    }
                }
                AppEvent::SessionStatsUpdated {
                    stats,
                    station_hash,
                } => {
                    self.session_stats = stats;
                    self.station_hash = station_hash;
                }
                AppEvent::UpdateChecked { result, manual } => {
                    if manual && !result.update_available && result.error.is_none() {
                        self.toasts.push(ToastItem::success(format!(
                            "Aplikasi sudah versi terbaru (v{})",
                            APP_VERSION
                        )));
                    }
                    self.update_check = Some(result);
                }
                AppEvent::UpdateDownloadProgress(st) => {
                    self.update_dl_status = st;
                }
                AppEvent::ConfirmRepeatQueue {
                    track,
                    pos,
                    target_tab,
                    reason,
                } => {
                    self.pending_repeat = Some(PendingConfirmRepeat {
                        track,
                        pos,
                        target_tab,
                        reason,
                    });
                }
                AppEvent::QueueCompleted { .. } => {
                    self.send_cmd(AppCommand::LoadDjLocalStats);
                }
                AppEvent::LoadingState { key, active } => {
                    if active {
                        self.loading_keys.insert(key.to_string());
                    } else {
                        self.loading_keys.remove(key);
                    }
                }
                AppEvent::Toast { is_error, text } => {
                    if is_error {
                        self.toasts.push(ToastItem::error(text));
                    } else {
                        self.toasts.push(ToastItem::success(text));
                    }
                }
            }
        }
    }
}

impl eframe::App for RadioCasterApp {
    fn logic(&mut self, ctx: &egui::Context, _frame: &mut eframe::Frame) {
        self.process_events();

        let audio_state = self.audio.get_state();
        if audio_state.is_playing || audio_state.is_loading {
            ctx.request_repaint_after(std::time::Duration::from_millis(120));
        }
    }

    fn ui(&mut self, ui: &mut egui::Ui, _frame: &mut eframe::Frame) {
        let ctx = ui.ctx().clone();
        handle_frameless_window_resize(&ctx);
        self.handle_global_shortcuts(&ctx);

        if self.is_mini_mode {
            egui::CentralPanel::default()
                .frame(
                    egui::Frame::NONE
                        .fill(CHASSIS_BG)
                        .stroke(egui::Stroke::new(1.0, BORDER_COLOR))
                        .inner_margin(egui::Margin::symmetric(12, 8)),
                )
                .show(ui, |ui| {
                    crate::ui::top_rack::render_mini_deck(ui, self);
                });
            render_toasts(&ctx, &mut self.toasts);
            return;
        }

        let audio_state = self.audio.get_state();

        // Top Rack Bar (Zone 1)
        egui::Panel::top("zone1_top_rack")
            .frame(
                egui::Frame::NONE
                    .fill(CHASSIS_BG)
                    .inner_margin(egui::Margin {
                        left: 14,
                        right: 14,
                        top: 8,
                        bottom: 8,
                    }),
            )
            .show(ui, |ui| {
                crate::ui::top_rack::render_top_rack(ui, self);
            });

        // Slim Native Status Bar
        egui::Panel::bottom("studio_footer")
            .frame(
                egui::Frame::NONE
                    .fill(CHASSIS_BG)
                    .stroke(egui::Stroke::new(1.0, BORDER_COLOR))
                    .inner_margin(egui::Margin::symmetric(14, 5)),
            )
            .show(ui, |ui| {
                ui.horizontal(|ui| {
                    let port = if self.config.server_port == 0 {
                        8000
                    } else {
                        self.config.server_port
                    };
                    let (dot_r, _) =
                        ui.allocate_exact_size(egui::vec2(7.0, 7.0), egui::Sense::hover());
                    ui.painter().circle_filled(
                        dot_r.center(),
                        3.5,
                        crate::ui::theme::STATUS_SUCCESS,
                    );
                    ui.label(mono_text(format!("Relay :{port}"), 11.0, TEXT_SECONDARY));
                    ui.label(mono_text("•", 11.0, TEXT_MUTED));
                    ui.label(mono_text(
                        format!(
                            "Cache: {} lagu ({:.0} MB)",
                            self.cache_stats.total_files, self.cache_stats.total_size_mb
                        ),
                        11.0,
                        TEXT_SECONDARY,
                    ));

                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        ui.label(mono_text(
                            "Ctrl+F Cari  •  Ctrl+, Pengaturan  •  Space Preview",
                            10.5,
                            TEXT_MUTED,
                        ));
                    });
                });
            });

        // Central 2-Column Broadcast Workbench (Zone 2 Left 7/12 + Zone 3 Right 5/12)
        egui::CentralPanel::default()
            .frame(
                egui::Frame::NONE
                    .fill(CHASSIS_BG)
                    .inner_margin(egui::Margin::symmetric(14, 6)),
            )
            .show(ui, |ui| {
                let total_w = ui.available_width();
                let total_h = ui.available_height();
                let gap = 14.0;
                let left_w = ((total_w - gap) * (7.0 / 12.0)).max(360.0);
                let right_w = (total_w - gap - left_w).max(300.0);

                ui.horizontal_top(|ui| {
                    // ZONE 2: Left Discovery & Catalog Deck
                    ui.allocate_ui_with_layout(
                        egui::vec2(left_w, total_h),
                        egui::Layout::top_down(egui::Align::Min),
                        |ui| {
                            ScrollArea::vertical()
                                .id_salt("zone2_scroll")
                                .auto_shrink([false, false])
                                .show(ui, |ui| {
                                    crate::ui::discovery_deck::render_discovery_deck(ui, self);
                                    ui.add_space(12.0);
                                    match self.catalog_tab {
                                        CatalogMainTab::Recommendations => {
                                            crate::ui::recommendations::render_recommendations(
                                                ui, self,
                                            );
                                        }
                                        CatalogMainTab::PlaylistSets => {
                                            crate::ui::playlist_sets::render_playlist_sets(
                                                ui, self,
                                            );
                                        }
                                    }
                                    ui.add_space(8.0);
                                });
                        },
                    );

                    ui.add_space(gap);

                    // ZONE 3: Right Cue & Live Queue Monitor
                    ui.allocate_ui_with_layout(
                        egui::vec2(right_w, total_h),
                        egui::Layout::top_down(egui::Align::Min),
                        |ui| {
                            ScrollArea::vertical()
                                .id_salt("zone3_scroll")
                                .auto_shrink([false, false])
                                .show(ui, |ui| {
                                    crate::ui::cue_deck::render_cue_deck(ui, self, &audio_state);
                                    ui.add_space(12.0);
                                    crate::ui::queue_monitor::render_queue_monitor(ui, self);
                                    ui.add_space(8.0);
                                });
                        },
                    );
                });
            });

        // Modals & Overlays
        crate::ui::modals::settings_modal::render_settings_modal(&ctx, self);
        crate::ui::modals::lyrics_modal::render_lyrics_modal(&ctx, self);
        crate::ui::modals::update_modal::render_update_modal(&ctx, self);
        crate::ui::modals::confirm_modal::render_confirm_modals(&ctx, self);
        render_onboarding_modal(&ctx, self);
        render_toasts(&ctx, &mut self.toasts);
    }
}

fn render_onboarding_modal(ctx: &egui::Context, app: &mut RadioCasterApp) {
    if !app.is_onboarding_open {
        return;
    }

    let steps: &[(&str, &str, &str)] = &[
        (
            "1 / 3 · Hubungkan ke RadioBOSS",
            "Buka Pengaturan (Ctrl+,) lalu masukkan Host/IP, Port (default 9000), dan Password Web Remote API dari RadioBOSS Anda.",
            "Tip: Aktifkan di RadioBOSS -> Settings -> Network / View -> Enable Remote Control API.",
        ),
        (
            "2 / 3 · Cari, Pratinjau & Klik Kanan",
            "Ketik judul lagu di kotak Cari (Ctrl+F), dengarkan pratinjau di headphone sebelum on-air, atau klik kanan baris lagu untuk menu cepat.",
            "Lagu yang dikirim dapat langsung disimpan sebagai cache MP3 lokal agar pemutaran berikutnya instan (0ms).",
        ),
        (
            "3 / 3 · Mini Mode & Mobile Remote",
            "Tekan Ctrl+M kapan saja untuk mengecilkan CastDeck menjadi panel mengambang di atas RadioBOSS. Aktifkan Mobile Remote di Pengaturan untuk kontrol dari HP via QR Code.",
            "Anda dapat membuka panduan ini kembali dari Pengaturan -> Sistem & Info -> Panduan Cepat.",
        ),
    ];

    let idx = (app.onboarding_step as usize).min(steps.len() - 1);
    let (title, body, tip) = steps[idx];
    let mut finish = false;

    egui::Window::new("Selamat Datang di CastDeck")
        .id(egui::Id::unique("castdeck_onboarding_modal"))
        .title_bar(false)
        .collapsible(false)
        .resizable(false)
        .anchor(egui::Align2::CENTER_CENTER, egui::vec2(0.0, 0.0))
        .fixed_size(egui::vec2(460.0, 220.0))
        .frame(crate::ui::theme::split_dialog_frame())
        .show(ctx, |ui| {
            egui::Frame::NONE
                .inner_margin(egui::Margin::same(20))
                .show(ui, |ui| {
                    ui.horizontal(|ui| {
                        ui.label(crate::ui::theme::bold_text("Panduan Cepat CastDeck", 16.0, crate::ui::theme::TEXT_PRIMARY));
                        ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                            if crate::ui::theme::window_close_x(ui) {
                                finish = true;
                            }
                        });
                    });
                    ui.add_space(10.0);
                    ui.label(crate::ui::theme::mono_text(title, 11.0, crate::ui::theme::AMBER_PRIMARY));
                    ui.add_space(6.0);
                    ui.add(egui::Label::new(crate::ui::theme::semibold_text(body, 12.5, crate::ui::theme::TEXT_PRIMARY)).wrap());
                    ui.add_space(8.0);
                    egui::Frame::NONE
                        .fill(egui::Color32::from_rgb(20, 20, 26))
                        .stroke(egui::Stroke::new(1.0, BORDER_COLOR))
                        .corner_radius(egui::CornerRadius::same(8))
                        .inner_margin(egui::Margin::symmetric(10, 8))
                        .show(ui, |ui| {
                            ui.add(egui::Label::new(crate::ui::theme::semibold_text(tip, 11.0, TEXT_SECONDARY)).wrap());
                        });
                    ui.add_space(14.0);
                    ui.horizontal(|ui| {
                        if crate::ui::theme::slate_button(ui, "Lewati").clicked() {
                            finish = true;
                        }
                        ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                            if idx + 1 >= steps.len() {
                                if crate::ui::theme::amber_button(ui, "Mulai Siaran").clicked() {
                                    finish = true;
                                }
                            } else if crate::ui::theme::amber_button(ui, "Selanjutnya").clicked() {
                                app.onboarding_step += 1;
                            }
                            if idx > 0 && crate::ui::theme::slate_button(ui, "Kembali").clicked() {
                                app.onboarding_step -= 1;
                            }
                        });
                    });
                });
        });

    if finish {
        app.is_onboarding_open = false;
        if !app.config.has_completed_onboarding {
            app.config.has_completed_onboarding = true;
            app.draft_config.has_completed_onboarding = true;
            app.send_cmd(AppCommand::SaveSettings(app.config.clone()));
        }
    }
}

fn load_logo_texture(ctx: &egui::Context) -> Option<TextureHandle> {
    let bytes = include_bytes!("../assets/logo.png");
    let img = image::load_from_memory(bytes).ok()?;
    let rgba = img.to_rgba8();
    let size = [rgba.width() as usize, rgba.height() as usize];
    let color_img = egui::ColorImage::from_rgba_unmultiplied(size, rgba.as_raw());
    Some(ctx.load_texture("rcb_logo", color_img, egui::TextureOptions::LINEAR))
}

pub fn format_float_time(secs: f32) -> String {
    let s = secs.max(0.0) as u64;
    let m = s / 60;
    let rem = s % 60;
    format!("{m:02}:{rem:02}")
}

pub fn load_app_icon_data() -> Option<Arc<egui::IconData>> {
    let bytes = include_bytes!("../assets/logo.png");
    let img = image::load_from_memory(bytes).ok()?;
    let rgba = img.to_rgba8();
    let (w, h) = (rgba.width(), rgba.height());
    Some(Arc::new(egui::IconData {
        rgba: rgba.into_raw(),
        width: w,
        height: h,
    }))
}

fn handle_frameless_window_resize(ctx: &egui::Context) {
    let is_max = ctx.input(|i| i.viewport().maximized.unwrap_or(false));
    if is_max {
        return;
    }
    let rect = ctx.content_rect();
    let Some(pos) = ctx.input(|i| i.pointer.hover_pos()) else {
        return;
    };
    let border = 5.0_f32;
    let left = pos.x <= rect.left() + border;
    let right = pos.x >= rect.right() - border;
    let top = pos.y <= rect.top() + border;
    let bottom = pos.y >= rect.bottom() - border;

    let dir = match (left, right, top, bottom) {
        (true, _, true, _) => Some((
            egui::ResizeDirection::NorthWest,
            egui::CursorIcon::ResizeNwSe,
        )),
        (_, true, true, _) => Some((
            egui::ResizeDirection::NorthEast,
            egui::CursorIcon::ResizeNeSw,
        )),
        (true, _, _, true) => Some((
            egui::ResizeDirection::SouthWest,
            egui::CursorIcon::ResizeNeSw,
        )),
        (_, true, _, true) => Some((
            egui::ResizeDirection::SouthEast,
            egui::CursorIcon::ResizeNwSe,
        )),
        (true, _, _, _) => Some((
            egui::ResizeDirection::West,
            egui::CursorIcon::ResizeHorizontal,
        )),
        (_, true, _, _) => Some((
            egui::ResizeDirection::East,
            egui::CursorIcon::ResizeHorizontal,
        )),
        (_, _, true, _) => Some((
            egui::ResizeDirection::North,
            egui::CursorIcon::ResizeVertical,
        )),
        (_, _, _, true) => Some((
            egui::ResizeDirection::South,
            egui::CursorIcon::ResizeVertical,
        )),
        _ => None,
    };

    if let Some((resize_dir, cursor)) = dir {
        ctx.set_cursor_icon(cursor);
        if ctx.input(|i| i.pointer.primary_pressed()) {
            ctx.send_viewport_cmd(egui::ViewportCommand::BeginResize(resize_dir));
        }
    }
}
