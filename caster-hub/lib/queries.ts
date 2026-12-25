import { getDb } from "@/lib/mongodb";
import { lookupOfficialGenre, normalizeGenre } from "@/lib/genre";

export interface ChartTrack {
  rank: number;
  video_id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  thumbnail_url: string;
  duration_formatted: string;
  total_plays: number;
  unique_stations: number;
  movement: string;
}

export interface NetworkStatsResult {
  success: boolean;
  mock_mode?: boolean;
  stats: {
    total_airtime_hours: number;
    total_songs_dispatched: number;
    total_music_hours: number;
    total_cache_saved_gb: number;
    active_stations_online: number;
  };
  live_ticker: Array<{
    video_id?: string;
    title: string;
    artist: string;
    thumbnail_url?: string;
    time_ago: string;
  }>;
}

export interface StationItem {
  station_hash: string;
  station_name: string;
  is_custom_name: boolean;
  public_stream_url: string;
  enable_online_requests: boolean;
  app_version: string;
  total_airtime_seconds: number;
  total_airtime_formatted: string;
  total_songs_played: number;
  cache_saved_mb: number;
  is_online: boolean;
  last_seen_at: string;
  now_playing: {
    video_id?: string;
    title?: string;
    artist?: string;
    thumbnail_url?: string;
    duration?: string;
  } | null;
}

function formatAirtime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}j ${m}m`;
}

function formatRelativeTime(dateInput: Date | string | number): string {
  const ts = new Date(dateInput).getTime();
  if (!Number.isFinite(ts)) return "Baru saja";
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return "Baru saja";
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} hari lalu`;
  const diffMonths = Math.floor(diffDays / 30);
  return `${diffMonths} bln lalu`;
}

function resolveThumbnailUrl(rawUrl: unknown, videoId: string): string {
  if (typeof rawUrl === "string" && rawUrl.trim().startsWith("http")) {
    return rawUrl.trim();
  }
  const clean = videoId.trim();
  if (clean.length >= 6 && /^[a-zA-Z0-9_-]+$/.test(clean)) {
    return `https://i.ytimg.com/vi/${clean}/hqdefault.jpg`;
  }
  return "";
}

export async function getChartsData(
  category: string = "top50",
  limit: number = 50
): Promise<{
  success: boolean;
  category: string;
  total: number;
  tracks: ChartTrack[];
  source: string;
}> {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const db = await getDb();

  if (!db) {
    const mockTracks: ChartTrack[] = [
      {
        rank: 1,
        video_id: "k1BfsO0mxWQ",
        title: "Dan...",
        artist: "Sheila On 7",
        album: "Sheila On 7",
        genre: "Pop",
        thumbnail_url: "https://i.ytimg.com/vi/k1BfsO0mxWQ/hqdefault.jpg",
        duration_formatted: "04:49",
        total_plays: 142,
        unique_stations: 28,
        movement: "NEW",
      },
      {
        rank: 2,
        video_id: "7q6B6J8lT3s",
        title: "Hati-Hati di Jalan",
        artist: "Tulus",
        album: "Manusia",
        genre: "Pop",
        thumbnail_url: "https://i.ytimg.com/vi/7q6B6J8lT3s/hqdefault.jpg",
        duration_formatted: "04:02",
        total_plays: 128,
        unique_stations: 24,
        movement: "+2",
      },
      {
        rank: 3,
        video_id: "0a1b2c3d4e",
        title: "Sial",
        artist: "Mahalini",
        album: "FABULA",
        genre: "Pop",
        thumbnail_url: "",
        duration_formatted: "04:03",
        total_plays: 110,
        unique_stations: 19,
        movement: "-1",
      },
    ];

    return {
      success: true,
      category,
      total: mockTracks.length,
      tracks: mockTracks,
      source: "mock_fallback",
    };
  }

  const eventsCol = db.collection("airplay_events");
  const now = new Date();
  let matchStage: Record<string, unknown> = {};

  if (category === "trending") {
    const fortyEightHoursAgo = new Date(now.getTime() - 48 * 3600 * 1000);
    matchStage = { created_at: { $gte: fortyEightHoursAgo } };
  } else if (category === "alltime") {
    matchStage = {};
  } else if (["morning", "afternoon", "night"].includes(category)) {
    matchStage = { time_belt: category };
  } else {
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
    matchStage = { created_at: { $gte: sevenDaysAgo } };
  }

  const buildPipeline = (match: Record<string, unknown>) => [
    { $match: match },
    {
      $group: {
        _id: "$video_id",
        total_plays: { $sum: 1 },
        stations: { $addToSet: "$station_hash" },
        title: { $first: "$title" },
        artist: { $first: "$artist" },
        album: { $first: "$album" },
        genre: { $first: "$genre" },
        thumbnail_url: { $first: "$thumbnail_url" },
        duration_seconds: { $first: "$duration_seconds" },
      },
    },
    {
      $project: {
        video_id: "$_id",
        title: 1,
        artist: 1,
        album: 1,
        genre: 1,
        thumbnail_url: 1,
        duration_seconds: 1,
        total_plays: 1,
        unique_stations: { $size: "$stations" },
      },
    },
    { $sort: { total_plays: -1, unique_stations: -1 } },
    { $limit: safeLimit },
  ];

  let results = await eventsCol.aggregate(buildPipeline(matchStage)).toArray();
  // Fallback to all-time chart if weekly/trending window has very few tracks
  if (results.length < 3 && Object.keys(matchStage).length > 0) {
    results = await eventsCol.aggregate(buildPipeline({})).toArray();
  }
  const formattedTracks: ChartTrack[] = results.map((t, idx) => {
    const durSec = typeof t.duration_seconds === "number" ? t.duration_seconds : 0;
    const m = Math.floor(durSec / 60);
    const s = durSec % 60;
    const vid = String(t.video_id || "");
    return {
      rank: idx + 1,
      video_id: vid,
      title: String(t.title || "Unknown Title"),
      artist: String(t.artist || "Unknown Artist"),
      album: String(t.album || "Single"),
      genre: String(t.genre || "Pop"),
      thumbnail_url: resolveThumbnailUrl(t.thumbnail_url, vid),
      duration_formatted: `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`,
      total_plays: Number(t.total_plays || 0),
      unique_stations: Number(t.unique_stations || 0),
      movement: idx === 0 ? "STABLE" : "+1",
    };
  });

  return {
    success: true,
    category,
    total: formattedTracks.length,
    tracks: formattedTracks,
    source: "live_database",
  };
}

export async function getNetworkStatsData(): Promise<NetworkStatsResult> {
  const db = await getDb();

  if (!db) {
    return {
      success: true,
      mock_mode: true,
      stats: {
        total_airtime_hours: 1420.5,
        total_songs_dispatched: 18450,
        total_music_hours: 1140.2,
        total_cache_saved_gb: 92.4,
        active_stations_online: 12,
      },
      live_ticker: [
        { title: "Dan...", artist: "Sheila On 7", time_ago: "2m lalu" },
        { title: "Hati-Hati di Jalan", artist: "Tulus", time_ago: "5m lalu" },
        { title: "Sial", artist: "Mahalini", time_ago: "9m lalu" },
      ],
    };
  }

  const stationsCol = db.collection("stations_pulse");
  const eventsCol = db.collection("airplay_events");

  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
  const activeStationsCount = await stationsCol.countDocuments({
    $or: [
      { last_seen_at: { $gte: tenMinutesAgo } },
      { last_seen_at: { $gte: tenMinutesAgo.toISOString() } },
    ],
  });

  const totalsAgg = await stationsCol
    .aggregate([
      {
        $group: {
          _id: null,
          total_airtime_seconds: { $sum: "$total_airtime_seconds" },
          total_songs_played: { $sum: "$total_songs_played" },
          total_music_duration_seconds: { $sum: "$total_music_duration_seconds" },
          total_cache_saved_bytes: { $sum: "$cache_saved_bytes" },
        },
      },
    ])
    .toArray();

  const totals = totalsAgg[0] || {
    total_airtime_seconds: 0,
    total_songs_played: 0,
    total_music_duration_seconds: 0,
    total_cache_saved_bytes: 0,
  };

  const recentEvents = await eventsCol.find({}).sort({ created_at: -1 }).limit(8).toArray();
  const liveTicker = recentEvents.map((e) => {
    const vid = String(e.video_id || "");
    return {
      video_id: vid,
      title: String(e.title || "Unknown Title"),
      artist: String(e.artist || "Unknown Artist"),
      thumbnail_url: resolveThumbnailUrl(e.thumbnail_url, vid),
      time_ago: formatRelativeTime(e.created_at),
    };
  });

  return {
    success: true,
    stats: {
      total_airtime_hours: +(Number(totals.total_airtime_seconds || 0) / 3600).toFixed(1),
      total_songs_dispatched: Number(totals.total_songs_played || 0),
      total_music_hours: +(Number(totals.total_music_duration_seconds || 0) / 3600).toFixed(1),
      total_cache_saved_gb: +(Number(totals.total_cache_saved_bytes || 0) / (1024 * 1024 * 1024)).toFixed(1),
      active_stations_online: activeStationsCount,
    },
    live_ticker: liveTicker,
  };
}

export async function getStationsData(): Promise<{
  success: boolean;
  mock_mode?: boolean;
  total_stations: number;
  online_count: number;
  stations: StationItem[];
}> {
  const db = await getDb();
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);

  if (db) {
    const stationsCol = db.collection("stations_pulse");
    const docs = await stationsCol.find({}).sort({ last_seen_at: -1 }).limit(100).toArray();

    const stations: StationItem[] = docs.map((doc, idx) => {
      const lastSeen = doc.last_seen_at ? new Date(doc.last_seen_at) : new Date(0);
      const isOnline = lastSeen >= tenMinutesAgo;
      const totalAirtimeSec = Number(doc.total_airtime_seconds || 0);
      const cacheSavedBytes = Number(doc.cache_saved_bytes || 0);
      const hashStr = String(doc.station_hash || "");
      const customName = typeof doc.station_name === "string" ? doc.station_name.trim() : "";
      const defaultAnonName = `Stasiun #${hashStr.slice(0, 6).toUpperCase() || (idx + 1).toString().padStart(4, "0")}`;

      return {
        station_hash: hashStr,
        station_name: customName || defaultAnonName,
        is_custom_name: Boolean(customName),
        public_stream_url: String(doc.public_stream_url || ""),
        enable_online_requests: doc.enable_online_requests !== false,
        app_version: String(doc.app_version || "1.0.0"),
        total_airtime_seconds: totalAirtimeSec,
        total_airtime_formatted: formatAirtime(totalAirtimeSec),
        total_songs_played: Number(doc.total_songs_played || 0),
        cache_saved_mb: Math.round(cacheSavedBytes / (1024 * 1024)),
        is_online: isOnline,
        last_seen_at: lastSeen.toISOString(),
        now_playing: (doc.now_playing as StationItem["now_playing"]) || null,
      };
    });

    return {
      success: true,
      total_stations: stations.length,
      online_count: stations.filter((s) => s.is_online).length,
      stations,
    };
  }

  const mockStations: StationItem[] = [
    {
      station_hash: "a1b2c3d4e5f60718",
      station_name: "Radio Komunitas Ardan Live",
      is_custom_name: true,
      public_stream_url: "",
      enable_online_requests: true,
      app_version: "1.0.0",
      total_airtime_seconds: 524000,
      total_airtime_formatted: "145j 33m",
      total_songs_played: 2420,
      cache_saved_mb: 8400,
      is_online: true,
      last_seen_at: new Date().toISOString(),
      now_playing: {
        title: "Hati-Hati di Jalan",
        artist: "Tulus",
        duration: "04:02",
      },
    },
    {
      station_hash: "f8e7d6c5b4a39281",
      station_name: "Prambors Studio Jakarta",
      is_custom_name: true,
      public_stream_url: "",
      enable_online_requests: true,
      app_version: "1.0.0",
      total_airtime_seconds: 412000,
      total_airtime_formatted: "114j 26m",
      total_songs_played: 1890,
      cache_saved_mb: 6100,
      is_online: true,
      last_seen_at: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
      now_playing: {
        title: "Sialan",
        artist: "Juicy Luicy ft. Adrian Khalif",
        duration: "03:45",
      },
    },
    {
      station_hash: "9988776655443322",
      station_name: "Stasiun #998877",
      is_custom_name: false,
      public_stream_url: "",
      enable_online_requests: true,
      app_version: "0.9.3",
      total_airtime_seconds: 289000,
      total_airtime_formatted: "80j 16m",
      total_songs_played: 1340,
      cache_saved_mb: 4500,
      is_online: true,
      last_seen_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      now_playing: {
        title: "Gala Bunga Matahari",
        artist: "Sal Priadi",
        duration: "03:51",
      },
    },
    {
      station_hash: "1122334455667788",
      station_name: "FM Suara Edukasi Kampus",
      is_custom_name: true,
      public_stream_url: "",
      enable_online_requests: true,
      app_version: "1.0.0",
      total_airtime_seconds: 198000,
      total_airtime_formatted: "55j 00m",
      total_songs_played: 980,
      cache_saved_mb: 3200,
      is_online: false,
      last_seen_at: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
      now_playing: null,
    },
    {
      station_hash: "554433221100aabb",
      station_name: "Stasiun #554433",
      is_custom_name: false,
      public_stream_url: "",
      enable_online_requests: true,
      app_version: "1.0.0",
      total_airtime_seconds: 142000,
      total_airtime_formatted: "39j 26m",
      total_songs_played: 670,
      cache_saved_mb: 2100,
      is_online: false,
      last_seen_at: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
      now_playing: null,
    },
  ];

  return {
    success: true,
    mock_mode: true,
    total_stations: mockStations.length,
    online_count: mockStations.filter((s) => s.is_online).length,
    stations: mockStations,
  };
}

export interface AnalyticsResult {
  success: boolean;
  mock_mode?: boolean;
  active_stations_online: number;
  total_events_analyzed: number;
  peak_window_label: string;
  peak_hours: Array<{ hour: string; weight: number; count: number }>;
  time_belts: Array<{ id: string; label: string; count: number; percentage: number }>;
  top_artists: Array<{ artist: string; count: number; percentage: number }>;
  genre_distribution: Array<{ genre: string; count: number; percentage: number }>;
  leaderboard: Array<{
    rank: number;
    station_hash: string;
    station_name: string;
    is_online: boolean;
    total_airtime_hours: number;
    total_airtime_formatted: string;
    total_songs_played: number;
  }>;
}

export interface StationDetailResult {
  station: StationItem | null;
  active_stations_online: number;
  recent_tracks: Array<{
    video_id: string;
    title: string;
    artist: string;
    thumbnail_url: string;
    time_ago: string;
  }>;
  top_tracks: Array<{
    rank: number;
    video_id: string;
    title: string;
    artist: string;
    thumbnail_url: string;
    plays: number;
  }>;
}

export async function getStationDetailData(stationId: string): Promise<StationDetailResult> {
  const cleanId = stationId.trim();
  const db = await getDb();
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);

  if (!db || !cleanId) {
    return {
      station: null,
      active_stations_online: 0,
      recent_tracks: [],
      top_tracks: [],
    };
  }

  const stationsCol = db.collection("stations_pulse");
  const eventsCol = db.collection("airplay_events");

  const [doc, activeCount] = await Promise.all([
    stationsCol
      .findOne({
        $or: [
          { station_hash: cleanId },
          { station_hash: { $regex: `^${cleanId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}` } },
        ],
      })
      .catch(() => null),
    stationsCol
      .countDocuments({
        $or: [
          { last_seen_at: { $gte: tenMinutesAgo } },
          { last_seen_at: { $gte: tenMinutesAgo.toISOString() } },
        ],
      })
      .catch(() => 0),
  ]);

  if (!doc) {
    return {
      station: null,
      active_stations_online: activeCount,
      recent_tracks: [],
      top_tracks: [],
    };
  }

  const fullHash = String(doc.station_hash || cleanId);
  const lastSeen = doc.last_seen_at ? new Date(doc.last_seen_at) : new Date(0);
  const totalAirtimeSec = Number(doc.total_airtime_seconds || 0);
  const cacheSavedBytes = Number(doc.cache_saved_bytes || 0);
  const customName = typeof doc.station_name === "string" ? doc.station_name.trim() : "";

  const station: StationItem = {
    station_hash: fullHash,
    station_name: customName || `Stasiun #${fullHash.slice(0, 6).toUpperCase()}`,
    is_custom_name: Boolean(customName),
    public_stream_url: String(doc.public_stream_url || ""),
    enable_online_requests: doc.enable_online_requests !== false,
    app_version: String(doc.app_version || "1.2.0"),
    total_airtime_seconds: totalAirtimeSec,
    total_airtime_formatted: formatAirtime(totalAirtimeSec),
    total_songs_played: Number(doc.total_songs_played || 0),
    cache_saved_mb: Math.round(cacheSavedBytes / (1024 * 1024)),
    is_online: lastSeen >= tenMinutesAgo,
    last_seen_at: lastSeen.toISOString(),
    now_playing: (doc.now_playing as StationItem["now_playing"]) || null,
  };

  const [recentDocs, topAgg] = await Promise.all([
    eventsCol
      .find({ station_hash: fullHash })
      .sort({ created_at: -1 })
      .limit(10)
      .toArray()
      .catch(() => []),
    eventsCol
      .aggregate([
        { $match: { station_hash: fullHash } },
        {
          $group: {
            _id: "$video_id",
            plays: { $sum: { $ifNull: ["$daily_plays", 1] } },
            title: { $first: "$title" },
            artist: { $first: "$artist" },
            thumbnail_url: { $first: "$thumbnail_url" },
          },
        },
        { $sort: { plays: -1 } },
        { $limit: 8 },
      ])
      .toArray()
      .catch(() => []),
  ]);

  // If now_playing lacks a cover URL, resolve it from recent_tracks or tracks_catalog by title
  if (station.now_playing?.title && !station.now_playing.thumbnail_url) {
    const npTitleLower = station.now_playing.title.trim().toLowerCase();
    const fromRecent = recentDocs.find(
      (r) => String(r.title || "").trim().toLowerCase() === npTitleLower
    );
    if (fromRecent) {
      const resolved = resolveThumbnailUrl(
        fromRecent.thumbnail_url,
        String(fromRecent.video_id || "")
      );
      if (resolved) {
        station.now_playing = { ...station.now_playing, thumbnail_url: resolved };
      }
    } else {
      const escaped = station.now_playing.title
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const catalogHit = await db
        .collection("tracks_catalog")
        .findOne(
          {
            $or: [
              { title: { $regex: `^${escaped}$`, $options: "i" } },
              { master_clean_title: { $regex: `^${escaped}$`, $options: "i" } },
            ],
          },
          { projection: { video_id: 1, thumbnail_url: 1 } }
        )
        .catch(() => null);
      if (catalogHit) {
        const resolved = resolveThumbnailUrl(
          catalogHit.thumbnail_url,
          String(catalogHit.video_id || "")
        );
        if (resolved) {
          station.now_playing = { ...station.now_playing, thumbnail_url: resolved };
        }
      }
    }
  }

  const recent_tracks = recentDocs.map((e) => {
    const vid = String(e.video_id || "");
    return {
      video_id: vid,
      title: String(e.title || "Unknown Title"),
      artist: String(e.artist || "Unknown Artist"),
      thumbnail_url: resolveThumbnailUrl(e.thumbnail_url, vid),
      time_ago: formatRelativeTime(e.created_at),
    };
  });

  const top_tracks = topAgg.map((t, idx) => {
    const vid = String(t._id || "");
    return {
      rank: idx + 1,
      video_id: vid,
      title: String(t.title || "Unknown Title"),
      artist: String(t.artist || "Unknown Artist"),
      thumbnail_url: resolveThumbnailUrl(t.thumbnail_url, vid),
      plays: Number(t.plays || 0),
    };
  });

  return {
    station,
    active_stations_online: activeCount,
    recent_tracks,
    top_tracks,
  };
}

export async function getAnalyticsData(): Promise<AnalyticsResult> {
  const db = await getDb();

  if (db) {
    const eventsCol = db.collection("airplay_events");
    const stationsCol = db.collection("stations_pulse");
    const tracksCol = db.collection("tracks_catalog");

    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);

    // Opportunistically enrich up to 8 top unverified tracks with official iTunes genre metadata
    const unverifiedTracks = await tracksCol
      .find({ genre_verified: { $ne: true } })
      .sort({ total_plays: -1 })
      .limit(8)
      .toArray()
      .catch(() => []);

    if (unverifiedTracks.length > 0) {
      await Promise.all(
        unverifiedTracks.map(async (t) => {
          const title = String(t.master_clean_title || t.title || "").trim();
          const artist = String(t.master_clean_artist || t.artist || "").trim();
          const official = await lookupOfficialGenre(title, artist);
          if (official) {
            await tracksCol
              .updateOne(
                { _id: t._id },
                { $set: { genre: official, genre_verified: true } }
              )
              .catch(() => {});
          } else {
            // Mark attempted so we don't keep retrying unknown tracks on every ISR cycle
            await tracksCol
              .updateOne(
                { _id: t._id },
                { $set: { genre_verified: true, genre: normalizeGenre(t.genre) ?? "Pop" } }
              )
              .catch(() => {});
          }
        })
      );
    }

    // Run independent aggregations safely so a single malformed document never breaks the page
    const [rawGenreAgg, topStations, hourlyAgg, beltAgg, activeStationsCount] =
      await Promise.all([
        tracksCol
          .aggregate([
            {
              $group: {
                _id: "$genre",
                count: { $sum: { $ifNull: ["$total_plays", 1] } },
              },
            },
          ])
          .toArray()
          .catch(() => []),
        stationsCol
          .find({})
          .sort({ total_airtime_seconds: -1, total_songs_played: -1 })
          .limit(8)
          .toArray()
          .catch(() => []),
        eventsCol
          .aggregate([
            { $match: { created_at: { $type: "date" } } },
            {
              $group: {
                _id: {
                  $multiply: [
                    {
                      $floor: {
                        $divide: [
                          { $hour: { date: "$created_at", timezone: "Asia/Jakarta" } },
                          2,
                        ],
                      },
                    },
                    2,
                  ],
                },
                count: { $sum: { $ifNull: ["$daily_plays", 1] } },
              },
            },
            { $sort: { _id: 1 } },
          ])
          .toArray()
          .catch(() => []),
        eventsCol
          .aggregate([
            {
              $group: {
                _id: { $ifNull: ["$time_belt", "night"] },
                count: { $sum: { $ifNull: ["$daily_plays", 1] } },
              },
            },
          ])
          .toArray()
          .catch(() => []),
        stationsCol
          .countDocuments({
            $or: [
              { last_seen_at: { $gte: tenMinutesAgo } },
              { last_seen_at: { $gte: tenMinutesAgo.toISOString() } },
            ],
          })
          .catch(() => 0),
      ]);

    // Filter strictly through canonical genre allowlist so artist names & noise never leak
    const genreTotals = new Map<string, number>();
    for (const g of rawGenreAgg) {
      const canonical = normalizeGenre(g._id);
      if (!canonical) continue;
      genreTotals.set(canonical, (genreTotals.get(canonical) ?? 0) + Number(g.count || 0));
    }

    const sortedGenres = Array.from(genreTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    const totalGenrePlays =
      sortedGenres.reduce((sum, [, count]) => sum + count, 0) || 1;
    const genreDistribution = sortedGenres.map(([genre, count]) => ({
      genre,
      count,
      percentage: Math.max(1, Math.round((count / totalGenrePlays) * 100)),
    }));

    const leaderBoard = topStations.map((st, idx) => {
      const hashStr = String(st.station_hash || "");
      const sec = Number(st.total_airtime_seconds || 0);
      const lastSeen = st.last_seen_at ? new Date(st.last_seen_at) : new Date(0);
      const customName = typeof st.station_name === "string" ? st.station_name.trim() : "";
      return {
        rank: idx + 1,
        station_hash: hashStr,
        station_name:
          customName || `Stasiun #${hashStr.slice(0, 6).toUpperCase() || idx + 1}`,
        is_online: lastSeen >= tenMinutesAgo,
        total_airtime_hours: +(sec / 3600).toFixed(1),
        total_airtime_formatted: formatAirtime(sec),
        total_songs_played: Number(st.total_songs_played || 0),
      };
    });

    const hourlyCountMap = new Map<number, number>(
      hourlyAgg.map((h) => [Number(h._id), Number(h.count || 0)])
    );
    const totalEventsAnalyzed = Array.from(hourlyCountMap.values()).reduce(
      (sum, c) => sum + c,
      0
    );
    const maxHourly = Math.max(1, ...Array.from(hourlyCountMap.values()));

    let bestHour = -1;
    let bestCount = 0;
    const peakHours = Array.from({ length: 12 }, (_, i) => {
      const hr = i * 2;
      const count = hourlyCountMap.get(hr) ?? 0;
      if (count > bestCount) {
        bestCount = count;
        bestHour = hr;
      }
      return {
        hour: `${String(hr).padStart(2, "0")}:00`,
        weight: totalEventsAnalyzed > 0 ? Math.round((count / maxHourly) * 100) : 0,
        count,
      };
    });

    const peakWindowLabel =
      bestHour >= 0
        ? `${String(bestHour).padStart(2, "0")}:00 – ${String((bestHour + 2) % 24).padStart(2, "0")}:00 WIB`
        : "Menunggu data siaran";

    const beltMap = new Map<string, number>(
      beltAgg.map((b) => [String(b._id || "night"), Number(b.count || 0)])
    );
    const beltTotal =
      Array.from(beltMap.values()).reduce((sum, c) => sum + c, 0) || 1;
    const beltDefs = [
      { id: "morning", label: "Pagi (05:00 – 10:00)" },
      { id: "afternoon", label: "Siang & Sore (10:00 – 18:00)" },
      { id: "night", label: "Malam (18:00 – 05:00)" },
    ];
    const timeBelts = beltDefs.map((b) => {
      const count = beltMap.get(b.id) ?? 0;
      return {
        id: b.id,
        label: b.label,
        count,
        percentage: totalEventsAnalyzed > 0 ? Math.round((count / beltTotal) * 100) : 0,
      };
    });

    return {
      success: true,
      active_stations_online: activeStationsCount,
      total_events_analyzed: totalEventsAnalyzed,
      peak_window_label: peakWindowLabel,
      peak_hours: peakHours,
      time_belts: timeBelts,
      top_artists: [],
      genre_distribution: genreDistribution,
      leaderboard: leaderBoard,
    };
  }

  return {
    success: true,
    mock_mode: true,
    active_stations_online: 0,
    total_events_analyzed: 0,
    peak_window_label: "08:00 – 10:00 WIB",
    peak_hours: [
      { hour: "00:00", weight: 15, count: 15 },
      { hour: "02:00", weight: 8, count: 8 },
      { hour: "04:00", weight: 12, count: 12 },
      { hour: "06:00", weight: 58, count: 58 },
      { hour: "08:00", weight: 92, count: 92 },
      { hour: "10:00", weight: 74, count: 74 },
      { hour: "12:00", weight: 65, count: 65 },
      { hour: "14:00", weight: 62, count: 62 },
      { hour: "16:00", weight: 88, count: 88 },
      { hour: "18:00", weight: 70, count: 70 },
      { hour: "20:00", weight: 82, count: 82 },
      { hour: "22:00", weight: 40, count: 40 },
    ],
    time_belts: [
      { id: "morning", label: "Pagi (05:00 – 10:00)", count: 150, percentage: 25 },
      { id: "afternoon", label: "Siang & Sore (10:00 – 18:00)", count: 290, percentage: 48 },
      { id: "night", label: "Malam (18:00 – 05:00)", count: 160, percentage: 27 },
    ],
    top_artists: [
      { artist: "Tulus", count: 420, percentage: 28 },
      { artist: "Juicy Luicy", count: 350, percentage: 23 },
      { artist: "Sheila On 7", count: 280, percentage: 19 },
      { artist: "Arctic Monkeys", count: 210, percentage: 14 },
      { artist: "Daniel Caesar", count: 140, percentage: 9 },
      { artist: "Olivia Rodrigo", count: 105, percentage: 7 },
    ],
    genre_distribution: [],
    leaderboard: [
      {
        rank: 1,
        station_hash: "a1b2c3d4e5f60718",
        station_name: "Radio Komunitas Ardan Live",
        is_online: true,
        total_airtime_hours: 145.5,
        total_airtime_formatted: "145j 33m",
        total_songs_played: 2420,
      },
    ],
  };
}
