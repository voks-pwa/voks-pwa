import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod";
import { getCorsHeaders } from "../_shared/cors.ts";
import { parseBody, validationError } from "../_shared/validation.ts";
import {
  bridgeRequest,
  cooldownErrorMessage,
  cooldownRemainingMs,
  findSongRequestMission,
  syncPlayedRequests,
} from "../_shared/songRequest.ts";

const searchSchema = z.object({
  action: z.literal("search"),
  q: z.string().trim().min(2, "Ketik minimal 2 karakter").max(100),
});

const submitSchema = z.object({
  action: z.literal("submit"),
  songID: z.number().int().positive("Pilih lagu dari katalog"),
  message: z.string().trim().max(300).optional(),
});

const syncSchema = z.object({
  action: z.literal("sync"),
});

const bodySchema = z.discriminatedUnion("action", [searchSchema, submitSchema, syncSchema]);

function json(body: unknown, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  const headers = getCorsHeaders(req.headers.get("origin"));

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers });
  }

  if (req.method !== "POST") {
    return json({ success: false, error: "Method not allowed" }, 405, headers);
  }

  const authHeader = req.headers.get("authorization");
  if (!authHeader) {
    return json({ success: false, error: "Login diperlukan untuk request lagu" }, 401, headers);
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data: authData, error: authError } = await supabase.auth.getUser(
    authHeader.replace("Bearer ", ""),
  );

  if (authError || !authData.user) {
    return json({ success: false, error: "Unauthorized" }, 401, headers);
  }

  const rawBody = await req.text().catch(() => null);
  const parsed = parseBody(rawBody, bodySchema);
  if (!parsed.success) {
    return validationError(parsed.error, headers);
  }

  if (parsed.data.action === "search") {
    const result = await bridgeRequest(
      `/request-songs?q=${encodeURIComponent(parsed.data.q)}`,
      { method: "GET" },
    );
    if (!result.ok) {
      return json(
        { success: false, error: result.data?.message ?? "Gagal memuat katalog lagu" },
        result.status >= 400 && result.status < 500 ? result.status : 502,
        headers,
      );
    }
    return json({ success: true, songs: result.data?.songs ?? [] }, 200, headers);
  }

  if (parsed.data.action === "sync") {
    const mission = await findSongRequestMission();
    const synced = await syncPlayedRequests(supabase, authData.user.id, mission);
    return json({ success: true, updated: synced.updated, reward: synced.reward }, 200, headers);
  }

  // Rate limit: one request per 15 minutes per user (based on the latest request).
  const { data: latest } = await supabase
    .from("song_requests")
    .select("created_at")
    .eq("user_id", authData.user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latest?.created_at) {
    const remaining = cooldownRemainingMs(latest.created_at);
    if (remaining > 0) {
      return json({ success: false, error: cooldownErrorMessage(remaining) }, 429, headers);
    }
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, email")
    .eq("id", authData.user.id)
    .maybeSingle();

  const username = (profile?.display_name || profile?.email || "Pendengar").toString().slice(0, 60);
  const clientIp = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();

  const bridge = await bridgeRequest("/request-song", {
    method: "POST",
    body: JSON.stringify({
      songID: parsed.data.songID,
      username,
      message: parsed.data.message ?? "",
      userIP: clientIp,
    }),
  });

  if (!bridge.ok) {
    const status = bridge.status >= 400 && bridge.status < 500 ? bridge.status : 502;
    return json(
      { success: false, error: bridge.data?.message ?? "Gagal mengirim request ke RadioDJ" },
      status,
      headers,
    );
  }

  const track = bridge.data?.request ?? {};
  const radiodjRequestId = Number(bridge.data?.radiodj_id ?? 0);

  const { data: inserted, error: insertError } = await supabase
    .from("song_requests")
    .insert({
      user_id: authData.user.id,
      song_title: String(track.title ?? ""),
      artist: String(track.artist ?? ""),
      song_id: parsed.data.songID,
      radiodj_request_id: Number.isFinite(radiodjRequestId) && radiodjRequestId > 0 ? radiodjRequestId : null,
      message: parsed.data.message ?? null,
      status: "pending",
    })
    .select()
    .single();

  if (insertError) {
    return json({ success: false, error: insertError.message }, 500, headers);
  }

  return json({ success: true, request: inserted, queued: true }, 200, headers);
});
