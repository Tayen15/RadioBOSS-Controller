use eframe::egui::{self, Color32, CornerRadius, Frame, Margin, Stroke};

use crate::app::{RadioCasterApp, SettingsTab};
use crate::events::AppCommand;
use crate::ui::theme::{
    amber_button, bold_text, mono_text, semibold_text, slate_button, window_close_x,
    AMBER_PRIMARY, BORDER_COLOR, DECK_BG, TEXT_MUTED, TEXT_PRIMARY, TEXT_SECONDARY,
};

pub const TARGET_TOP_SETTINGS: &str = "top_settings_btn";
pub const TARGET_RB_HOST: &str = "settings_rb_host";
pub const TARGET_RB_AUTH: &str = "settings_rb_auth";
pub const TARGET_MOBILE_TAB: &str = "settings_mobile_tab";
pub const TARGET_OMNIBOX: &str = "main_omnibox";
pub const TARGET_TOP_MINI: &str = "top_mini_btn";

/// Registers the screen-space rect of an interactive UI element for the spotlight tour.
pub fn set_tour_rect(ctx: &egui::Context, key: &'static str, rect: egui::Rect) {
    ctx.data_mut(|d| d.insert_temp(egui::Id::unique(("tour_rect", key)), rect));
}

fn get_tour_rect(ctx: &egui::Context, key: &'static str) -> Option<egui::Rect> {
    ctx.data(|d| d.get_temp::<egui::Rect>(egui::Id::unique(("tour_rect", key))))
}

struct TourStep {
    target_key: &'static str,
    step_label: &'static str,
    title: &'static str,
    body: &'static str,
    tip: &'static str,
}

const STEPS: &[TourStep] = &[
    TourStep {
        target_key: TARGET_TOP_SETTINGS,
        step_label: "Langkah 1 dari 6",
        title: "Buka Pengaturan Studio",
        body: "Klik langsung tombol Pengaturan di pojok kanan atas untuk menghubungkan CastDeck ke RadioBOSS (atau tekan Ctrl+,).",
        tip: "Tombol di dalam sorotan tetap bisa diklik langsung.",
    },
    TourStep {
        target_key: TARGET_RB_HOST,
        step_label: "Langkah 2 dari 6",
        title: "Isi Host / IP & Port RadioBOSS",
        body: "Masukkan alamat PC tempat RadioBOSS berjalan (default http://127.0.0.1) dan nomor Port Web Remote Control (default 9000).",
        tip: "Di RadioBOSS: Settings → Network / View → centang Enable Remote Control API.",
    },
    TourStep {
        target_key: TARGET_RB_AUTH,
        step_label: "Langkah 3 dari 6",
        title: "Password & Tes Koneksi Live",
        body: "Masukkan Password Remote Control sesuai yang diatur di RadioBOSS, lalu klik Tes Koneksi Live untuk memastikan status Terhubung.",
        tip: "Semua pengaturan tersimpan otomatis (autosave).",
    },
    TourStep {
        target_key: TARGET_MOBILE_TAB,
        step_label: "Langkah 4 dari 6",
        title: "Kontrol dari HP (Mobile Remote)",
        body: "Aktifkan Mobile Companion di tab ini untuk mendapatkan QR Code pairing dan PIN 6 digit di jaringan Wi-Fi studio yang sama.",
        tip: "Bisa juga mengaktifkan Mode Produser agar kontrol transport tetap terkunci di PC.",
    },
    TourStep {
        target_key: TARGET_OMNIBOX,
        step_label: "Langkah 5 dari 6",
        title: "Cari, Pratinjau & Klik Kanan",
        body: "Ketik judul lagu di kotak ini (shortcut Ctrl+F). Klik kanan baris lagu untuk menu cepat: Putar Berikutnya, Cue & Lirik, atau Tambah ke Set.",
        tip: "Pencarian menggabungkan disk lokal, lagu resmi, dan fallback otomatis.",
    },
    TourStep {
        target_key: TARGET_TOP_MINI,
        step_label: "Langkah 6 dari 6",
        title: "Mini Mode Always-on-Top",
        body: "Klik tombol Mini atau tekan Ctrl+M untuk mengecilkan CastDeck menjadi panel kontrol ringkas yang mengambang di atas RadioBOSS.",
        tip: "Panduan ini bisa dibuka ulang kapan saja di Pengaturan → Sistem & Info.",
    },
];

/// Renders the first-time DJ Name prompt followed by the interactive dimmed spotlight backdrop,
/// pulsing amber target ring, and anchored callout tooltip card.
pub fn render_spotlight_tour(ctx: &egui::Context, app: &mut RadioCasterApp) {
    if app.is_onboarding_dj_prompt {
        render_dj_name_prompt(ctx, app);
        return;
    }
    if !app.is_onboarding_open {
        return;
    }

    let step_idx = (app.onboarding_step as usize).min(STEPS.len() - 1);

    // React automatically when user clicks the real Settings button on Step 0!
    if step_idx == 0 && app.is_settings_open {
        app.onboarding_step = 1;
        app.settings_tab = SettingsTab::Connection;
    }

    let step_idx = (app.onboarding_step as usize).min(STEPS.len() - 1);
    let step = &STEPS[step_idx];

    let screen = ctx.content_rect();
    let target_opt = get_tour_rect(ctx, step.target_key)
        .map(|r| r.expand(5.0).intersect(screen))
        .filter(|r| r.width() > 4.0 && r.height() > 4.0);

    // Dim the rest of the screen with 4 non-blocking/semi-transparent panels leaving a clear hole
    let dim_col = Color32::from_rgba_unmultiplied(6, 6, 10, 192);
    let painter = ctx.layer_painter(egui::LayerId::new(
        egui::Order::Foreground,
        egui::Id::unique("castdeck_tour_dim_layer"),
    ));

    if let Some(hole) = target_opt {
        let top_r = egui::Rect::from_min_max(screen.min, egui::pos2(screen.max.x, hole.min.y));
        let bot_r = egui::Rect::from_min_max(egui::pos2(screen.min.x, hole.max.y), screen.max);
        let left_r = egui::Rect::from_min_max(
            egui::pos2(screen.min.x, hole.min.y),
            egui::pos2(hole.min.x, hole.max.y),
        );
        let right_r = egui::Rect::from_min_max(
            egui::pos2(hole.max.x, hole.min.y),
            egui::pos2(screen.max.x, hole.max.y),
        );
        for r in [top_r, bot_r, left_r, right_r] {
            if r.width() > 0.0 && r.height() > 0.0 {
                painter.rect_filled(r, CornerRadius::ZERO, dim_col);
            }
        }

        // Subtle pulsing amber highlight ring around the real UI element
        let t = ctx.input(|i| i.time) as f32;
        let pulse = (t * 3.8).sin() * 0.5 + 0.5;
        let glow_alpha = (55.0 + pulse * 65.0) as u8;
        painter.rect_stroke(
            hole.expand(2.0 + pulse * 2.5),
            CornerRadius::same(10),
            Stroke::new(
                2.5,
                Color32::from_rgba_unmultiplied(245, 158, 11, glow_alpha),
            ),
            egui::StrokeKind::Outside,
        );
        painter.rect_stroke(
            hole,
            CornerRadius::same(8),
            Stroke::new(2.0, AMBER_PRIMARY),
            egui::StrokeKind::Outside,
        );
        ctx.request_repaint_after(std::time::Duration::from_millis(32));
    } else {
        painter.rect_filled(screen, CornerRadius::ZERO, dim_col);
    }

    // Position the anchored callout card cleanly adjacent to the spotlighted element
    let card_w = 344.0_f32;
    let est_h = 205.0_f32;
    let card_pos = if let Some(hole) = target_opt {
        let mut x = hole.center().x - card_w * 0.5;
        x = x.clamp(screen.left() + 16.0, (screen.right() - card_w - 16.0).max(16.0));
        let y = if hole.bottom() + est_h + 18.0 <= screen.bottom() {
            hole.bottom() + 14.0
        } else if hole.top() - est_h - 14.0 >= screen.top() + 8.0 {
            hole.top() - est_h - 14.0
        } else {
            // Place to the right or left if neither above nor below fits
            let right_x = hole.right() + 16.0;
            if right_x + card_w <= screen.right() - 16.0 {
                x = right_x;
            } else {
                x = (hole.left() - card_w - 16.0).max(screen.left() + 16.0);
            }
            hole.top().clamp(screen.top() + 16.0, (screen.bottom() - est_h - 16.0).max(16.0))
        };
        egui::pos2(x, y)
    } else {
        screen.center() - egui::vec2(card_w * 0.5, est_h * 0.5)
    };

    let mut action: Option<i8> = None; // -1 back, 1 next, 99 finish

    egui::Area::new(egui::Id::unique("castdeck_tour_callout_area"))
        .fixed_pos(card_pos)
        .order(egui::Order::Tooltip)
        .show(ctx, |ui| {
            Frame::NONE
                .fill(DECK_BG)
                .stroke(Stroke::new(1.5, AMBER_PRIMARY))
                .corner_radius(CornerRadius::same(12))
                .inner_margin(Margin::same(16))
                .shadow(egui::Shadow {
                    offset: [0, 8],
                    blur: 24,
                    spread: 0,
                    color: Color32::from_black_alpha(150),
                })
                .show(ui, |ui| {
                    ui.set_width(card_w - 32.0);
                    ui.horizontal(|ui| {
                        ui.label(mono_text(step.step_label, 10.5, AMBER_PRIMARY));
                        ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                            if window_close_x(ui) {
                                action = Some(99);
                            }
                        });
                    });
                    ui.add_space(4.0);
                    ui.label(bold_text(step.title, 15.0, TEXT_PRIMARY));
                    ui.add_space(6.0);
                    ui.add(egui::Label::new(semibold_text(step.body, 12.0, TEXT_PRIMARY)).wrap());
                    ui.add_space(8.0);

                    Frame::NONE
                        .fill(Color32::from_rgb(24, 24, 30))
                        .stroke(Stroke::new(1.0, BORDER_COLOR))
                        .corner_radius(CornerRadius::same(7))
                        .inner_margin(Margin::symmetric(9, 6))
                        .show(ui, |ui| {
                            ui.add(
                                egui::Label::new(semibold_text(step.tip, 11.0, TEXT_SECONDARY))
                                    .wrap(),
                            );
                        });

                    ui.add_space(10.0);

                    // Step progress dots
                    ui.horizontal(|ui| {
                        ui.spacing_mut().item_spacing.x = 5.0;
                        for i in 0..STEPS.len() {
                            let (dr, _) = ui.allocate_exact_size(
                                egui::vec2(if i == step_idx { 18.0 } else { 6.0 }, 6.0),
                                egui::Sense::hover(),
                            );
                            let c = if i == step_idx {
                                AMBER_PRIMARY
                            } else if i < step_idx {
                                Color32::from_rgb(160, 105, 20)
                            } else {
                                TEXT_MUTED
                            };
                            ui.painter().rect_filled(dr, CornerRadius::same(3), c);
                        }
                    });

                    ui.add_space(10.0);
                    ui.horizontal(|ui| {
                        if slate_button(ui, "Lewati").clicked() {
                            action = Some(99);
                        }
                        ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                            if step_idx + 1 >= STEPS.len() {
                                if amber_button(ui, "Selesai").clicked() {
                                    action = Some(99);
                                }
                            } else if amber_button(ui, "Lanjut").clicked() {
                                action = Some(1);
                            }
                            if step_idx > 0 && slate_button(ui, "Kembali").clicked() {
                                action = Some(-1);
                            }
                        });
                    });
                });
        });

    if let Some(act) = action {
        match act {
            99 => {
                app.is_onboarding_open = false;
                if !app.config.has_completed_onboarding {
                    app.config.has_completed_onboarding = true;
                    app.draft_config.has_completed_onboarding = true;
                    app.config.last_seen_version = crate::models::APP_VERSION.to_string();
                    app.draft_config.last_seen_version = crate::models::APP_VERSION.to_string();
                    app.send_cmd(AppCommand::SaveSettings(app.config.clone()));
                }
            }
            1 => {
                let next = (step_idx + 1).min(STEPS.len() - 1);
                sync_ui_for_step(app, next);
                app.onboarding_step = next as u8;
            }
            -1 => {
                let prev = step_idx.saturating_sub(1);
                sync_ui_for_step(app, prev);
                app.onboarding_step = prev as u8;
            }
            _ => {}
        }
    }
}

fn sync_ui_for_step(app: &mut RadioCasterApp, step_idx: usize) {
    match step_idx {
        0 => {
            app.is_settings_open = false;
        }
        1 | 2 => {
            app.draft_config = app.config.clone();
            app.is_settings_open = true;
            app.settings_tab = SettingsTab::Connection;
        }
        3 => {
            app.draft_config = app.config.clone();
            app.is_settings_open = true;
            app.settings_tab = SettingsTab::MobileRemote;
        }
        4 | 5 => {
            app.is_settings_open = false;
        }
        _ => {}
    }
}

fn render_dj_name_prompt(ctx: &egui::Context, app: &mut RadioCasterApp) {
    let screen = ctx.content_rect();
    let dim_col = Color32::from_rgba_unmultiplied(6, 6, 10, 200);
    ctx.layer_painter(egui::LayerId::new(
        egui::Order::Foreground,
        egui::Id::unique("castdeck_dj_prompt_dim"),
    ))
    .rect_filled(screen, CornerRadius::ZERO, dim_col);

    let mut start_tour = false;
    let mut skip_all = false;

    egui::Window::new("Profil DJ CastDeck")
        .id(egui::Id::unique("castdeck_dj_prompt_win"))
        .title_bar(false)
        .collapsible(false)
        .resizable(false)
        .anchor(egui::Align2::CENTER_CENTER, egui::vec2(0.0, 0.0))
        .fixed_size(egui::vec2(440.0, 225.0))
        .order(egui::Order::Tooltip)
        .frame(crate::ui::theme::split_dialog_frame())
        .show(ctx, |ui| {
            Frame::NONE
                .inner_margin(Margin::same(20))
                .show(ui, |ui| {
                    ui.horizontal(|ui| {
                        ui.label(bold_text("Selamat Datang di CastDeck", 16.5, TEXT_PRIMARY));
                        ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                            if window_close_x(ui) {
                                skip_all = true;
                            }
                        });
                    });
                    ui.add_space(6.0);
                    ui.add(
                        egui::Label::new(semibold_text(
                            "Masukkan nama DJ / penyiar Anda untuk ditampilkan di jaringan CasterHub sebelum memulai panduan singkat.",
                            12.0,
                            TEXT_SECONDARY,
                        ))
                        .wrap(),
                    );
                    ui.add_space(12.0);
                    ui.label(semibold_text("Nama DJ / Penyiar", 11.5, TEXT_PRIMARY));
                    ui.add_space(4.0);
                    let edit = ui.add_sized(
                        [ui.available_width(), 32.0],
                        egui::TextEdit::singleline(&mut app.draft_config.station_public_name)
                            .hint_text("Contoh: Prof. Aikon"),
                    );
                    if edit.lost_focus() && ui.input(|i| i.key_pressed(egui::Key::Enter)) {
                        start_tour = true;
                    }
                    ui.add_space(16.0);
                    ui.horizontal(|ui| {
                        if slate_button(ui, "Lewati Panduan").clicked() {
                            skip_all = true;
                        }
                        ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                            if amber_button(ui, "Simpan & Mulai Panduan").clicked() {
                                start_tour = true;
                            }
                        });
                    });
                });
        });

    if start_tour {
        app.config.station_public_name = app.draft_config.station_public_name.trim().to_string();
        app.draft_config.station_public_name = app.config.station_public_name.clone();
        app.send_cmd(AppCommand::SaveSettings(app.config.clone()));
        app.is_onboarding_dj_prompt = false;
        app.onboarding_step = 0;
        app.is_onboarding_open = true;
    } else if skip_all {
        app.config.station_public_name = app.draft_config.station_public_name.trim().to_string();
        app.draft_config.station_public_name = app.config.station_public_name.clone();
        app.config.has_completed_onboarding = true;
        app.draft_config.has_completed_onboarding = true;
        app.send_cmd(AppCommand::SaveSettings(app.config.clone()));
        app.is_onboarding_dj_prompt = false;
        app.is_onboarding_open = false;
    }
}
