export const REQUEST_COOLDOWN_MINUTES = 15;
export const REQUEST_COOLDOWN_MS = REQUEST_COOLDOWN_MINUTES * 60 * 1000;

export function cooldownRemainingMs(createdAt: string, now = Date.now()): number {
  const created = Date.parse(createdAt);
  if (Number.isNaN(created)) return 0;
  return Math.max(0, created + REQUEST_COOLDOWN_MS - now);
}

export function cooldownErrorMessage(remainingMs: number): string {
  const minutes = Math.max(1, Math.ceil(remainingMs / 60000));
  return `Tunggu ${minutes} menit sebelum mengirim request lagu berikutnya`;
}

export async function bridgeRequest(
  path: string,
  init: { method: string; body?: string },
): Promise<{ ok: boolean; status: number; data: any }> {
  const baseUrl = Deno.env.get("VOXS_SONG_REQUEST_BRIDGE_URL");
  const secret = Deno.env.get("VOXS_SONG_REQUEST_SECRET");
  if (!baseUrl || !secret) {
    return { ok: false, status: 500, data: { message: "Bridge request lagu belum dikonfigurasi" } };
  }

  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
      method: init.method,
      headers: {
        "Content-Type": "application/json",
        "X-Voks-Bridge-Key": secret,
      },
      body: init.body,
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, data };
  } catch {
    return { ok: false, status: 502, data: { message: "Bridge request lagu tidak bisa dihubungi" } };
  }
}

/** Looks up the active WordPress mission with action `song_request_played`. */
export async function findSongRequestMission(): Promise<{ id: number; reward: number } | null> {
  const wpUrl = (Deno.env.get("WP_API_URL") ?? "https://voksradio.com/wp-json/wp/v2").replace(/\/$/, "");
  try {
    const response = await fetch(`${wpUrl}/missions?per_page=100`, {
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return null;
    const missions = await response.json();
    if (!Array.isArray(missions)) return null;
    const match = missions.find((m: any) => {
      const acf = m?.acf ?? {};
      return (acf.mission_action ?? acf.action) === "song_request_played" && (acf.mission_active ?? acf.active) !== false;
    });
    if (!match) return null;
    const id = Number(match.id);
    const reward = Number(match.acf?.mission_vxp ?? match.acf?.reward ?? 0);
    if (!Number.isFinite(id) || id <= 0) return null;
    return { id, reward: Number.isFinite(reward) && reward > 0 ? Math.round(reward) : 0 };
  } catch {
    return null;
  }
}

/**
 * Checks RadioDJ request rows belonging to `userId` that are not yet marked
 * played, and awards the mission VXP through the `mark_song_request_played`
 * RPC for each one RadioDJ reports as played.
 */
export async function syncPlayedRequests(
  supabase: any,
  userId: string,
  mission: { id: number; reward: number } | null,
): Promise<{ updated: Array<{ id: string; reward: number }>; reward: number }> {
  const { data: pending, error } = await supabase
    .from("song_requests")
    .select("id, radiodj_request_id")
    .eq("user_id", userId)
    .is("played_at", null)
    .not("radiodj_request_id", "is", null)
    .neq("status", "rejected")
    .order("created_at", { ascending: false })
    .limit(20);

  if (error || !pending?.length) return { updated: [], reward: 0 };

  const ids = [
    ...new Set(
      pending
        .map((r: any) => Number(r.radiodj_request_id))
        .filter((n: number) => Number.isFinite(n) && n > 0),
    ),
  ];
  if (!ids.length) return { updated: [], reward: 0 };

  const statusResult = await bridgeRequest(`/request-status?ids=${ids.join(",")}`, { method: "GET" });
  if (!statusResult.ok || !Array.isArray(statusResult.data?.statuses)) return { updated: [], reward: 0 };

  const playedIds = new Set(
    statusResult.data.statuses
      .filter((s: any) => Number(s.played) === 1)
      .map((s: any) => Number(s.id)),
  );
  if (!playedIds.size) return { updated: [], reward: 0 };

  const updated: Array<{ id: string; reward: number }> = [];
  let totalReward = 0;

  for (const row of pending) {
    if (!playedIds.has(Number(row.radiodj_request_id))) continue;
    const { data, error: rpcError } = await supabase.rpc("mark_song_request_played", {
      p_request_id: row.id,
      p_mission_id: mission?.id ?? null,
      p_reward_vxp: mission?.reward ?? 0,
    });
    if (rpcError) {
      console.error("[song-request] mark_song_request_played failed", row.id, rpcError.message);
      continue;
    }
    const reward = Number(data?.reward ?? 0);
    totalReward += reward;
    updated.push({ id: row.id, reward });
  }

  return { updated, reward: totalReward };
}
