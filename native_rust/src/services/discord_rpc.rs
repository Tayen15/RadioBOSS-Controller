use std::sync::mpsc::{self, Sender};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use discord_rich_presence::{activity, DiscordIpc, DiscordIpcClient};

/// Default Discord Application ID for CastDeck Rich Presence.
pub const DEFAULT_DISCORD_APP_ID: &str = "986199093544103968";

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum DiscordPresenceUpdate {
    Disabled,
    Standby {
        client_id: String,
        dj_name: String,
        casterhub_url: String,
    },
    Playing {
        client_id: String,
        title: String,
        dj_name: String,
        cover_url: Option<String>,
        casterhub_url: String,
        position_secs: u64,
        duration_secs: u64,
    },
}

#[derive(Clone)]
pub struct DiscordRpcService {
    tx: Sender<DiscordPresenceUpdate>,
}

impl Default for DiscordRpcService {
    fn default() -> Self {
        Self::new()
    }
}

impl DiscordRpcService {
    pub fn new() -> Self {
        let (tx, rx) = mpsc::channel::<DiscordPresenceUpdate>();

        std::thread::Builder::new()
            .name("castdeck-discord-rpc".to_string())
            .spawn(move || {
                let mut client: Option<DiscordIpcClient> = None;
                let mut active_client_id = String::new();
                let mut last_applied: Option<DiscordPresenceUpdate> = None;
                let mut last_retry = Instant::now() - Duration::from_secs(60);

                while let Ok(mut update) = rx.recv() {
                    while let Ok(newer) = rx.try_recv() {
                        update = newer;
                    }

                    if let Some(ref prev) = last_applied {
                        if !should_send_update(prev, &update) && client.is_some() {
                            continue;
                        }
                    }

                    match &update {
                        DiscordPresenceUpdate::Disabled => {
                            if let Some(mut c) = client.take() {
                                let _ = c.clear_activity();
                                let _ = c.close();
                            }
                            active_client_id.clear();
                            last_applied = Some(update);
                        }
                        DiscordPresenceUpdate::Standby {
                            client_id,
                            dj_name,
                            casterhub_url,
                        } => {
                            let app_id = resolve_client_id(client_id);
                            if !ensure_connected(
                                &mut client,
                                &mut active_client_id,
                                &app_id,
                                &mut last_retry,
                            ) {
                                continue;
                            }

                            let state_txt = if dj_name.trim().is_empty() {
                                "Ready to broadcast".to_string()
                            } else {
                                truncate_discord(
                                    &format!("DJ {} • Ready to broadcast", dj_name.trim()),
                                    120,
                                )
                            };

                            let mut act = activity::Activity::new()
                                .details("Standby in Studio")
                                .state(&state_txt)
                                .activity_type(activity::ActivityType::Listening)
                                .assets(activity::Assets::new().large_image("castdeck"));

                            if let Some(url) = valid_http_url(casterhub_url) {
                                act = act.buttons(vec![activity::Button::new(
                                    "Open CasterHub",
                                    url,
                                )]);
                            }

                            if let Some(ref mut c) = client {
                                if c.set_activity(act).is_ok() {
                                    last_applied = Some(update);
                                } else {
                                    let _ = c.close();
                                    client = None;
                                }
                            }
                        }
                        DiscordPresenceUpdate::Playing {
                            client_id,
                            title,
                            dj_name,
                            cover_url,
                            casterhub_url,
                            position_secs,
                            duration_secs,
                        } => {
                            let app_id = resolve_client_id(client_id);
                            if !ensure_connected(
                                &mut client,
                                &mut active_client_id,
                                &app_id,
                                &mut last_retry,
                            ) {
                                continue;
                            }

                            let details_txt = truncate_discord(title.trim(), 120);
                            let state_txt = if dj_name.trim().is_empty() {
                                "On-Air via RadioBOSS".to_string()
                            } else {
                                truncate_discord(&format!("On-Air • DJ {}", dj_name.trim()), 120)
                            };

                            let assets = match cover_url.as_deref().and_then(valid_http_url) {
                                Some(img) => activity::Assets::new()
                                    .large_image(img)
                                    .small_image("castdeck"),
                                None => activity::Assets::new().large_image("castdeck"),
                            };

                            let now_epoch = SystemTime::now()
                                .duration_since(UNIX_EPOCH)
                                .map(|d| d.as_secs() as i64)
                                .unwrap_or(0);
                            let start_ts = now_epoch.saturating_sub(*position_secs as i64);

                            let mut act = activity::Activity::new()
                                .details(&details_txt)
                                .state(&state_txt)
                                .activity_type(activity::ActivityType::Listening)
                                .assets(assets);

                            if *duration_secs > 0 && *duration_secs >= *position_secs {
                                let end_ts = start_ts + (*duration_secs as i64);
                                act = act.timestamps(
                                    activity::Timestamps::new().start(start_ts).end(end_ts),
                                );
                            } else if now_epoch > 0 {
                                act = act.timestamps(activity::Timestamps::new().start(start_ts));
                            }

                            if let Some(url) = valid_http_url(casterhub_url) {
                                act = act.buttons(vec![activity::Button::new(
                                    "Open CasterHub",
                                    url,
                                )]);
                            }

                            if let Some(ref mut c) = client {
                                if c.set_activity(act).is_ok() {
                                    last_applied = Some(update);
                                } else {
                                    let _ = c.close();
                                    client = None;
                                }
                            }
                        }
                    }
                }

                if let Some(mut c) = client {
                    let _ = c.clear_activity();
                    let _ = c.close();
                }
            })
            .ok();

        Self { tx }
    }

    pub fn update(&self, update: DiscordPresenceUpdate) {
        let _ = self.tx.send(update);
    }
}

fn should_send_update(prev: &DiscordPresenceUpdate, next: &DiscordPresenceUpdate) -> bool {
    match (prev, next) {
        (
            DiscordPresenceUpdate::Playing {
                client_id: c1,
                title: t1,
                dj_name: d1,
                cover_url: img1,
                casterhub_url: u1,
                position_secs: p1,
                duration_secs: dur1,
            },
            DiscordPresenceUpdate::Playing {
                client_id: c2,
                title: t2,
                dj_name: d2,
                cover_url: img2,
                casterhub_url: u2,
                position_secs: p2,
                duration_secs: dur2,
            },
        ) => {
            c1 != c2
                || t1 != t2
                || d1 != d2
                || img1 != img2
                || u1 != u2
                || dur1 != dur2
                || p2.abs_diff(*p1) > 6
        }
        _ => prev != next,
    }
}

fn valid_http_url(raw: &str) -> Option<&str> {
    let t = raw.trim();
    if t.starts_with("https://") || t.starts_with("http://") {
        Some(t)
    } else {
        None
    }
}

fn resolve_client_id(raw: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.len() >= 15 && trimmed.chars().all(|c| c.is_ascii_digit()) {
        trimmed.to_string()
    } else {
        DEFAULT_DISCORD_APP_ID.to_string()
    }
}

fn truncate_discord(s: &str, max_chars: usize) -> String {
    if s.chars().count() <= max_chars {
        s.to_string()
    } else {
        let cut: String = s.chars().take(max_chars.saturating_sub(1)).collect();
        format!("{cut}…")
    }
}

fn ensure_connected(
    client: &mut Option<DiscordIpcClient>,
    active_id: &mut String,
    target_id: &str,
    last_retry: &mut Instant,
) -> bool {
    if client.is_some() && active_id == target_id {
        return true;
    }
    if active_id != target_id {
        if let Some(mut old) = client.take() {
            let _ = old.clear_activity();
            let _ = old.close();
        }
        *last_retry = Instant::now() - Duration::from_secs(60);
    }
    if last_retry.elapsed() < Duration::from_secs(25) {
        return false;
    }
    *last_retry = Instant::now();

    match DiscordIpcClient::new(target_id) {
        Ok(mut c) => {
            if c.connect().is_ok() {
                *active_id = target_id.to_string();
                *client = Some(c);
                true
            } else {
                false
            }
        }
        Err(_) => false,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_should_send_update_throttles_normal_playback_ticks() {
        let a = DiscordPresenceUpdate::Playing {
            client_id: "986199093544103968".into(),
            title: "LANY - Stuck".into(),
            dj_name: "Prof. Aikon".into(),
            cover_url: Some("https://lh3.googleusercontent.com/test=w240-h240".into()),
            casterhub_url: "https://casterhub.oktaa.my.id/station/abc".into(),
            position_secs: 10,
            duration_secs: 184,
        };
        let b = DiscordPresenceUpdate::Playing {
            client_id: "986199093544103968".into(),
            title: "LANY - Stuck".into(),
            dj_name: "Prof. Aikon".into(),
            cover_url: Some("https://lh3.googleusercontent.com/test=w240-h240".into()),
            casterhub_url: "https://casterhub.oktaa.my.id/station/abc".into(),
            position_secs: 12,
            duration_secs: 184,
        };
        let seeked = DiscordPresenceUpdate::Playing {
            client_id: "986199093544103968".into(),
            title: "LANY - Stuck".into(),
            dj_name: "Prof. Aikon".into(),
            cover_url: Some("https://lh3.googleusercontent.com/test=w240-h240".into()),
            casterhub_url: "https://casterhub.oktaa.my.id/station/abc".into(),
            position_secs: 45,
            duration_secs: 184,
        };
        assert!(!should_send_update(&a, &b));
        assert!(should_send_update(&a, &seeked));
    }
}
