import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/mongodb";
import { SyncPayloadSchema } from "@/lib/schemas/telemetry";
import { lookupOfficialGenre, normalizeGenre } from "@/lib/genre";

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = SyncPayloadSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Invalid payload format", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const {
      station_hash,
      station_name,
      public_stream_url,
      enable_online_requests,
      app_version,
      airtime_delta_seconds,
      cache_saved_bytes,
      now_playing,
      events,
    } = parsed.data;

    const now = new Date();
    const db = await getDb();

    // If MongoDB URI is not configured yet, return graceful mock acknowledgment
    if (!db) {
      // Purge ISR cache immediately so listeners see fresh On-Air & chart data without hard refresh
    try {
      revalidatePath("/");
      revalidatePath("/stations");
      revalidatePath(`/station/${station_hash}`);
      if (events.length > 0) {
        revalidatePath("/charts");
        revalidatePath("/analytics");
      }
    } catch {
      // Safe no-op outside Next.js ISR runtime
    }

    return NextResponse.json({
        success: true,
        mock_mode: true,
        message: "Telemetry received (Database pending configuration).",
        processed_events: events.length,
      });
    }

    // 1. Update or Insert Station Pulse (Air-Time, Last Seen, Saved Bytes, Station Name, Now Playing, Stream URL)
    const stationsCol = db.collection("stations_pulse");
    const totalMusicSeconds = events.reduce((sum, e) => sum + e.duration_seconds, 0);

    const stationUpdateSet: Record<string, any> = {
      app_version,
      last_seen_at: now,
      enable_online_requests: enable_online_requests !== false,
    };
    if (station_name && station_name.trim().length > 0) {
      stationUpdateSet.station_name = station_name.trim();
    }
    if (public_stream_url && public_stream_url.trim().length > 0) {
      stationUpdateSet.public_stream_url = public_stream_url.trim();
    }
    // Update live now_playing (enriching thumbnail_url from tracks_catalog if client omitted it)
    let enrichedNowPlaying =
      now_playing && now_playing.title ? { ...now_playing } : null;
    if (enrichedNowPlaying && !enrichedNowPlaying.thumbnail_url && enrichedNowPlaying.title) {
      const escaped = enrichedNowPlaying.title
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const hit = await db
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
      if (hit) {
        const rawThumb =
          typeof hit.thumbnail_url === "string" && hit.thumbnail_url.startsWith("http")
            ? hit.thumbnail_url
            : hit.video_id
            ? `https://i.ytimg.com/vi/${String(hit.video_id)}/hqdefault.jpg`
            : "";
        if (rawThumb) {
          enrichedNowPlaying.thumbnail_url = rawThumb;
        }
        if (!enrichedNowPlaying.video_id && hit.video_id) {
          enrichedNowPlaying.video_id = String(hit.video_id);
        }
      }
    }
    stationUpdateSet.now_playing = enrichedNowPlaying;

    await stationsCol.updateOne(
      { station_hash },
      {
        $inc: {
          total_airtime_seconds: airtime_delta_seconds,
          total_songs_played: events.length,
          total_music_duration_seconds: totalMusicSeconds,
          cache_saved_bytes: cache_saved_bytes,
        },
        $set: stationUpdateSet,
        $setOnInsert: {
          first_seen_at: now,
        },
      },
      { upsert: true }
    );

    // 2. Ingest Airplay Events with Daily Station Deduplication
    const eventsCol = db.collection("airplay_events");
    const tracksCol = db.collection("tracks_catalog");

    // Ensure Indexes are set (idempotent)
    await eventsCol.createIndex({ created_at: 1 }, { expireAfterSeconds: 2592000 }); // TTL 30 days
    await eventsCol
      .createIndex({ station_hash: 1, video_id: 1, date_bucket: 1 }, { unique: true })
      .catch(() => {});

    for (const evt of events) {
      const evtDate = new Date(evt.timestamp * 1000);
      const dateBucket = evtDate.toISOString().split("T")[0];

      // Handle Crowd-Cleaned Metadata Variant Tracking
      const cleanTitle = evt.clean_title?.trim() || evt.title.trim();
      const cleanArtist = evt.clean_artist?.trim() || evt.artist?.trim() || "";

      // Resolve official genre: reuse verified catalog genre first, else enrich via iTunes
      const existingTrack = await tracksCol
        .findOne(
          { video_id: evt.video_id },
          { projection: { genre: 1, genre_verified: 1 } }
        )
        .catch(() => null);

      const existingCanonical =
        existingTrack?.genre_verified ? normalizeGenre(existingTrack.genre) : null;
      const incomingCanonical = normalizeGenre(evt.genre);

      let resolvedGenre = existingCanonical;
      let genreVerified = Boolean(existingCanonical);

      if (!resolvedGenre) {
        const officialGenre = await lookupOfficialGenre(cleanTitle, cleanArtist);
        if (officialGenre) {
          resolvedGenre = officialGenre;
          genreVerified = true;
        } else {
          resolvedGenre = incomingCanonical ?? "Pop";
          genreVerified = false;
        }
      }

      // Upsert daily deduplication per station
      await eventsCol.updateOne(
        {
          station_hash,
          video_id: evt.video_id,
          date_bucket: dateBucket,
        },
        {
          $setOnInsert: {
            station_hash,
            video_id: evt.video_id,
            title: evt.title,
            artist: evt.artist,
            album: evt.album,
            genre: resolvedGenre,
            thumbnail_url: evt.thumbnail_url || "",
            duration_seconds: evt.duration_seconds,
            action_type: evt.action_type,
            time_belt: evt.time_belt,
            date_bucket: dateBucket,
            created_at: evtDate,
          },
          $inc: { daily_plays: 1 },
        },
        { upsert: true }
      );

      // Update Catalog Crowd-Cleaned Info & Global Score
      await tracksCol.updateOne(
        { video_id: evt.video_id },
        {
          $set: {
            title: evt.title,
            artist: evt.artist,
            album: evt.album,
            genre: resolvedGenre,
            genre_verified: genreVerified,
            thumbnail_url: evt.thumbnail_url,
            duration_seconds: evt.duration_seconds,
            duration_formatted: evt.duration_formatted,
            master_clean_title: cleanTitle,
            master_clean_artist: cleanArtist,
            last_played_at: evtDate,
          },
          $inc: { total_plays: 1 },
          $addToSet: { stations: station_hash },
        },
        { upsert: true }
      );
    }

    // Purge ISR cache immediately so listeners see fresh On-Air & chart data without hard refresh
    try {
      revalidatePath("/");
      revalidatePath("/stations");
      revalidatePath(`/station/${station_hash}`);
      if (events.length > 0) {
        revalidatePath("/charts");
        revalidatePath("/analytics");
      }
    } catch {
      // Safe no-op outside Next.js ISR runtime
    }

    return NextResponse.json({
      success: true,
      message: "Telemetry processed successfully.",
      processed_events: events.length,
      airtime_recorded: airtime_delta_seconds,
    });
  } catch (error: any) {
    console.error("Telemetry sync error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
