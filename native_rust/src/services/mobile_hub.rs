use std::net::UdpSocket;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, RwLock};

use serde::Serialize;
use tokio::sync::broadcast;

use crate::models::radioboss::{NowPlayingTrack, PlaylistItem};

#[derive(Debug, Clone, Default, Serialize)]
pub struct MobileStudioSnapshot {
    pub connected: bool,
    pub now_playing: Option<NowPlayingTrack>,
    pub playlist: Vec<PlaylistItem>,
    pub active_tab: String,
    pub allow_transport: bool,
    pub connected_clients: usize,
}

/// Shared real-time broadcast state hub syncing CastDeck Desktop <-> Mobile WebApp clients.
#[derive(Clone)]
pub struct MobileHub {
    snapshot: Arc<RwLock<MobileStudioSnapshot>>,
    tx: broadcast::Sender<String>,
    clients: Arc<AtomicUsize>,
}

impl Default for MobileHub {
    fn default() -> Self {
        Self::new()
    }
}

impl MobileHub {
    pub fn new() -> Self {
        let (tx, _) = broadcast::channel(64);
        Self {
            snapshot: Arc::new(RwLock::new(MobileStudioSnapshot::default())),
            tx,
            clients: Arc::new(AtomicUsize::new(0)),
        }
    }

    pub fn subscribe(&self) -> broadcast::Receiver<String> {
        self.tx.subscribe()
    }

    pub fn get_snapshot(&self) -> MobileStudioSnapshot {
        let mut s = self.snapshot.read().unwrap().clone();
        s.connected_clients = self.clients.load(Ordering::Relaxed);
        s
    }

    pub fn snapshot_json(&self) -> String {
        serde_json::to_string(&self.get_snapshot()).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn client_connected(&self) -> usize {
        let n = self.clients.fetch_add(1, Ordering::Relaxed) + 1;
        self.broadcast();
        n
    }

    pub fn client_disconnected(&self) -> usize {
        let prev = self.clients.fetch_sub(1, Ordering::Relaxed);
        let n = prev.saturating_sub(1);
        self.broadcast();
        n
    }

    pub fn connected_count(&self) -> usize {
        self.clients.load(Ordering::Relaxed)
    }

    pub fn update_status(
        &self,
        connected: bool,
        now_playing: Option<NowPlayingTrack>,
        active_tab: &str,
        allow_transport: bool,
    ) {
        {
            let mut guard = self.snapshot.write().unwrap();
            guard.connected = connected;
            guard.now_playing = now_playing;
            guard.active_tab = active_tab.to_string();
            guard.allow_transport = allow_transport;
            guard.connected_clients = self.clients.load(Ordering::Relaxed);
        }
        self.broadcast();
    }

    pub fn update_playlist(&self, playlist: Vec<PlaylistItem>) {
        {
            let mut guard = self.snapshot.write().unwrap();
            guard.playlist = playlist;
            guard.connected_clients = self.clients.load(Ordering::Relaxed);
        }
        self.broadcast();
    }

    pub fn update_permissions(&self, allow_transport: bool) {
        {
            let mut guard = self.snapshot.write().unwrap();
            guard.allow_transport = allow_transport;
        }
        self.broadcast();
    }

    fn broadcast(&self) {
        if self.tx.receiver_count() > 0 {
            let _ = self.tx.send(self.snapshot_json());
        }
    }

    /// Detects the active LAN IPv4 address of the studio PC (zero packets sent).
    pub fn get_local_lan_ip() -> String {
        if let Ok(sock) = UdpSocket::bind("0.0.0.0:0") {
            if sock.connect("8.8.8.8:80").is_ok() {
                if let Ok(addr) = sock.local_addr() {
                    let ip = addr.ip().to_string();
                    if !ip.starts_with("127.") {
                        return ip;
                    }
                }
            }
        }
        "127.0.0.1".to_string()
    }
}
