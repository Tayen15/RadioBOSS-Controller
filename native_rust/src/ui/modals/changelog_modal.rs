use eframe::egui::{self, Color32, CornerRadius, Frame, Margin, Stroke};

use crate::app::RadioCasterApp;
use crate::events::AppCommand;
use crate::models::APP_VERSION;
use crate::services::system_service;
use crate::ui::theme::{
    amber_button, bold_text, mono_text, semibold_text, slate_button, status_pill, window_close_x,
    AMBER_PRIMARY, BORDER_COLOR, DECK_BG, SIGNAL_CYAN, STATUS_SUCCESS, TEXT_PRIMARY,
    TEXT_SECONDARY,
};

struct ChangelogEntry {
    tag: &'static str,
    title: &'static str,
    desc: &'static str,
}

const CURRENT_CHANGELOG: &[ChangelogEntry] = &[
    ChangelogEntry {
        tag: "BARU",
        title: "Pencarian Lagu Otomatis Saat Mengetik",
        desc: "Cukup ketik judul atau nama artis di kolom Cari Lagu, hasil akan muncul otomatis tanpa perlu menekan Enter atau tombol Cari.",
    },
    ChangelogEntry {
        tag: "BARU",
        title: "Dukungan Discord Rich Presence",
        desc: "Menampilkan lagu yang sedang On-Air atau status standby studio langsung di profil Discord Anda. Dapat diatur di Pengaturan.",
    },
    ChangelogEntry {
        tag: "BARU",
        title: "Tab Pintasan Keyboard & Tombol Salin Cepat",
        desc: "Daftar lengkap pintasan keyboard kini tersedia di Pengaturan. Tombol Salin (format Artis - Judul) ditambahkan di Deck Persiapan dan bilah On-Air.",
    },
    ChangelogEntry {
        tag: "BARU",
        title: "Logo Baru CastDeck & Indikator Update di Header",
        desc: "Identitas ikon baru di desktop, tray, dan Mobile Companion, lengkap dengan progres instalasi pembaruan langsung di header.",
    },
    ChangelogEntry {
        tag: "PERBAIKAN",
        title: "Menu Klik Kanan & Pesan Koneksi Lebih Jelas",
        desc: "Jarak dan sorotan menu klik kanan dirapikan, serta pesan saat RadioBOSS terputus kini mudah dipahami tanpa menampilkan alamat teknis atau password.",
    },
];

pub fn render_changelog_modal(ctx: &egui::Context, app: &mut RadioCasterApp) {
    if !app.is_changelog_open {
        return;
    }

    if ctx.input(|i| i.key_pressed(egui::Key::Escape)) {
        dismiss_changelog(app);
        return;
    }

    // Subtle dim backdrop
    let screen = ctx.content_rect();
    egui::Area::new(egui::Id::unique("castdeck_changelog_backdrop"))
        .order(egui::Order::Middle)
        .fixed_pos(screen.min)
        .show(ctx, |ui| {
            let resp = ui.allocate_response(screen.size(), egui::Sense::click());
            ui.painter()
                .rect_filled(screen, CornerRadius::ZERO, Color32::from_rgba_unmultiplied(0, 0, 0, 145));
            if resp.clicked() {
                dismiss_changelog(app);
            }
        });

    let mut is_open = app.is_changelog_open;
    let win_w = 540.0_f32;
    let win_h = (screen.height() - 80.0).clamp(380.0, 520.0);

    egui::Window::new("Yang Baru di CastDeck")
        .id(egui::Id::unique("castdeck_changelog_modal"))
        .open(&mut is_open)
        .title_bar(false)
        .collapsible(false)
        .resizable(false)
        .order(egui::Order::Foreground)
        .anchor(egui::Align2::CENTER_CENTER, egui::vec2(0.0, 0.0))
        .frame(
            Frame::NONE
                .fill(DECK_BG)
                .stroke(Stroke::new(1.0, Color32::from_rgb(48, 48, 58)))
                .corner_radius(CornerRadius::same(12))
                .inner_margin(Margin::same(18)),
        )
        .fixed_size(egui::vec2(win_w, win_h))
        .show(ctx, |ui| {
            // Header
            ui.horizontal(|ui| {
                if let Some(ref tex) = app.logo_texture {
                    ui.add(
                        egui::Image::new(tex)
                            .fit_to_exact_size(egui::vec2(32.0, 32.0))
                            .corner_radius(CornerRadius::same(7)),
                    );
                    ui.add_space(4.0);
                }
                ui.vertical(|ui| {
                    ui.spacing_mut().item_spacing.y = 2.0;
                    ui.horizontal(|ui| {
                        ui.label(bold_text("Yang Baru di CastDeck", 16.0, TEXT_PRIMARY));
                        status_pill(ui, &format!("v{APP_VERSION}"), AMBER_PRIMARY);
                    });
                    ui.label(semibold_text(
                        "Ringkasan pembaruan terbaru pada versi yang terpasang.",
                        11.5,
                        TEXT_SECONDARY,
                    ));
                });
                ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                    if window_close_x(ui) {
                        dismiss_changelog(app);
                    }
                });
            });

            ui.add_space(10.0);
            ui.separator();
            ui.add_space(8.0);

            // Scrollable Changelog Items
            egui::ScrollArea::vertical()
                .id_salt("changelog_modal_scroll")
                .max_height((win_h - 148.0).max(200.0))
                .auto_shrink([false, false])
                .show(ui, |ui| {
                    ui.spacing_mut().item_spacing.y = 8.0;
                    for entry in CURRENT_CHANGELOG {
                        let tag_col = if entry.tag == "PERBAIKAN" {
                            STATUS_SUCCESS
                        } else {
                            AMBER_PRIMARY
                        };
                        Frame::NONE
                            .fill(Color32::from_rgb(16, 16, 21))
                            .stroke(Stroke::new(1.0, BORDER_COLOR))
                            .corner_radius(CornerRadius::same(8))
                            .inner_margin(Margin::symmetric(12, 10))
                            .show(ui, |ui| {
                                ui.set_width(ui.available_width());
                                ui.horizontal(|ui| {
                                    status_pill(ui, entry.tag, tag_col);
                                    ui.add_space(4.0);
                                    ui.label(bold_text(entry.title, 12.5, TEXT_PRIMARY));
                                });
                                ui.add_space(4.0);
                                ui.add(
                                    egui::Label::new(semibold_text(
                                        entry.desc,
                                        11.5,
                                        TEXT_SECONDARY,
                                    ))
                                    .wrap(),
                                );
                            });
                    }
                });

            ui.add_space(10.0);
            ui.separator();
            ui.add_space(8.0);

            // Footer Actions
            ui.horizontal(|ui| {
                if ui
                    .link(mono_text("Catatan lengkap di GitHub", 11.0, SIGNAL_CYAN))
                    .clicked()
                {
                    system_service::open_in_system(
                        "https://github.com/Tayen15/RadioBOSS-Controller/releases/latest",
                    );
                }
                ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                    if amber_button(ui, "Mengerti, Mulai Siaran").clicked() {
                        dismiss_changelog(app);
                    }
                    if slate_button(ui, "Pintasan Keyboard").clicked() {
                        dismiss_changelog(app);
                        app.draft_config = app.config.clone();
                        app.settings_tab = crate::app::SettingsTab::Shortcuts;
                        app.is_settings_open = true;
                    }
                });
            });
        });

    if !is_open {
        dismiss_changelog(app);
    }
}

fn dismiss_changelog(app: &mut RadioCasterApp) {
    app.is_changelog_open = false;
    if app.config.last_seen_version != APP_VERSION {
        app.config.last_seen_version = APP_VERSION.to_string();
        app.draft_config.last_seen_version = APP_VERSION.to_string();
        app.send_cmd(AppCommand::SaveSettings(app.config.clone()));
    }
}
