import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod";
import { getCorsHeaders } from "../_shared/cors.ts";
import { parseBody, validationError } from "../_shared/validation.ts";

const searchSchema = z.object({
  action: z.literal("search"),
  q: z.string().trim().min(2, "Ketik minimal 2 karakter").max(100),
});

const submitSchema = z.object({
  action: z.literal("submit"),
  songID: z.number().int().positive("Pilih lagu dari katalog"),
  message: z.string().trim().max(300).optional(),
});

const bodySchema = z.discriminatedUnion("action", [searchSchema, submitSchema]);

function json(body: unknown, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json" },
  });
}

async function bridgeRequest(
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
      signal: AbortSignal.timeout(10000),
    });
    const data = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, data };
  } catch {
    return { ok: false, status: 502, data: { message: "Bridge request lagu tidak bisa dihubungi" } };
  }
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

  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("song_requests")
    .select("*", { count: "exact", head: true })
    .eq("user_id", authData.user.id)
    .gte("created_at", fiveMinutesAgo);

  if ((count ?? 0) > 0) {
    return json(
      { success: false, error: "Tunggu 5 menit sebelum mengirim request lagu berikutnya" },
      429,
      headers,
    );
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

  const { data: inserted, error: insertError } = await supabase
    .from("song_requests")
    .insert({
      user_id: authData.user.id,
      song_title: String(track.title ?? ""),
      artist: String(track.artist ?? ""),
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
