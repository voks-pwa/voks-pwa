import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod";
import { getCorsHeaders } from "../_shared/cors.ts";
import { parseBody, validationError } from "../_shared/validation.ts";

const inputSchema = z.object({
  songTitle: z.string().trim().min(2, "Judul lagu minimal 2 karakter").max(120),
  artist: z.string().trim().min(1, "Nama artis wajib diisi").max(120),
  message: z.string().trim().max(300).optional(),
});

Deno.serve(async (req) => {
  const headers = getCorsHeaders(req.headers.get("origin"));

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers });
  }

  const authHeader = req.headers.get("authorization");
  if (!authHeader) {
    return new Response(
      JSON.stringify({ success: false, error: "Login diperlukan untuk request lagu" }),
      { status: 401, headers },
    );
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data: authData, error: authError } = await supabase.auth.getUser(
    authHeader.replace("Bearer ", ""),
  );

  if (authError || !authData.user) {
    return new Response(
      JSON.stringify({ success: false, error: "Unauthorized" }),
      { status: 401, headers },
    );
  }

  const rawBody = await req.text().catch(() => null);
  const parsed = parseBody(rawBody, inputSchema);
  if (!parsed.success) {
    return validationError(parsed.error, headers);
  }

  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("song_requests")
    .select("*", { count: "exact", head: true })
    .eq("user_id", authData.user.id)
    .gte("created_at", fiveMinutesAgo);

  if ((count ?? 0) > 0) {
    return new Response(
      JSON.stringify({ success: false, error: "Tunggu 5 menit sebelum mengirim request lagu berikutnya" }),
      { status: 429, headers },
    );
  }

  const { data: inserted, error: insertError } = await supabase
    .from("song_requests")
    .insert({
      user_id: authData.user.id,
      song_title: parsed.data.songTitle,
      artist: parsed.data.artist,
      message: parsed.data.message ?? null,
      status: "pending",
    })
    .select()
    .single();

  if (insertError) {
    return new Response(
      JSON.stringify({ success: false, error: insertError.message }),
      { status: 500, headers },
    );
  }

  const azuraRequestUrl = Deno.env.get("AZURACAST_REQUEST_URL");
  if (azuraRequestUrl) {
    void fetch(azuraRequestUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        song_title: parsed.data.songTitle,
        artist: parsed.data.artist,
        message: parsed.data.message ?? "",
      }),
    }).catch(() => {});
  }

  return new Response(
    JSON.stringify({ success: true, request: inserted }),
    { headers },
  );
});
