use std::fs;
use std::sync::{Arc, RwLock};

use serde_json::Value;

use crate::models::config::AppConfig;
use crate::services::db_service::DatabaseService;

/// Manages AppConfig loading, SQLite persistence, config.json mirroring, and legacy domain migration.
#[derive(Clone)]
pub struct SettingsService {
    db: DatabaseService,
    config: Arc<RwLock<AppConfig>>,
}

impl SettingsService {
    pub fn new(db: DatabaseService) -> Self {
        let mut loaded = Self::load_initial(&db);
        // Auto-migrate legacy Vercel / rcb.oktaa.my.id URL to official CasterHub domain
        let mut migrated = false;
        let cur_url = loaded.casterhub_url.trim().trim_end_matches('/');
        if cur_url.is_empty()
            || cur_url == "https://radio-boss-controller.vercel.app"
            || cur_url == "https://rcb.oktaa.my.id"
        {
            loaded.casterhub_url = "https://casterhub.oktaa.my.id".to_string();
            migrated = true;
        }

        let service = Self {
            db,
            config: Arc::new(RwLock::new(loaded.clone())),
        };
        if migrated {
            service.persist(&loaded);
        }
        service
    }

    fn load_initial(db: &DatabaseService) -> AppConfig {
        // 1. Try SQLite `settings` table first (strip explicit JSON nulls so #[serde(default)] applies)
        let mut map = db.get_all_settings();
        map.retain(|_, v| !v.is_null());
        if !map.is_empty() {
            if let Ok(cfg) = serde_json::from_value::<AppConfig>(Value::Object(map)) {
                return cfg;
            }
        }

        // 2. Fallback to config.json in storage directory
        let config_file = db.storage_dir().join("config.json");
        if config_file.is_file() {
            if let Ok(raw) = fs::read_to_string(&config_file) {
                if let Ok(Value::Object(mut json_map)) = serde_json::from_str::<Value>(&raw) {
                    json_map.retain(|_, v| !v.is_null());
                    if let Ok(cfg) = serde_json::from_value::<AppConfig>(Value::Object(json_map)) {
                        return cfg;
                    }
                }
            }
        }

        AppConfig::default()
    }

    pub fn get_config(&self) -> AppConfig {
        self.config.read().unwrap().clone()
    }

    pub fn update_config(&self, mut new_cfg: AppConfig) -> Result<AppConfig, String> {
        let old_data_dir = self.config.read().unwrap().custom_data_dir.clone();
        if new_cfg.custom_data_dir != old_data_dir {
            let relocated = self.db.relocate_storage(&new_cfg.custom_data_dir)?;
            if new_cfg.custom_data_dir.trim().is_empty() {
                new_cfg.custom_data_dir = String::new();
            } else {
                new_cfg.custom_data_dir = relocated.to_string_lossy().to_string();
            }
        }

        self.persist(&new_cfg);
        *self.config.write().unwrap() = new_cfg.clone();
        Ok(new_cfg)
    }

    fn persist(&self, cfg: &AppConfig) {
        if let Ok(Value::Object(map)) = serde_json::to_value(cfg) {
            self.db.save_all_settings(&map);
        }
        let config_file = self.db.storage_dir().join("config.json");
        if let Ok(pretty) = serde_json::to_string_pretty(cfg) {
            let _ = fs::write(config_file, pretty);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_settings_null_resilience_and_domain_migration() {
        let tmp = std::env::temp_dir().join(format!("rcb_cfg_test_{}", uuid::Uuid::new_v4()));
        fs::create_dir_all(&tmp).unwrap();
        let legacy_json = serde_json::json!({
            "radioboss_host": "http://192.168.1.50",
            "radioboss_port": 9001,
            "custom_cache_dir": null,
            "total_airtime_seconds": null,
            "casterhub_url": "https://radio-boss-controller.vercel.app"
        });
        fs::write(tmp.join("config.json"), legacy_json.to_string()).unwrap();

        let db = DatabaseService::new_at_dir(tmp.clone()).unwrap();
        let svc = SettingsService::new(db);
        let loaded = svc.get_config();
        assert_eq!(loaded.radioboss_host, "http://192.168.1.50");
        assert_eq!(loaded.radioboss_port, 9001);
        assert_eq!(loaded.casterhub_url, "https://casterhub.oktaa.my.id");
        assert_eq!(loaded.custom_cache_dir, "");

        let _ = fs::remove_dir_all(&tmp);
    }
}
