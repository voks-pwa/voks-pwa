import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod";
import { requireAdmin } from "../_shared/adminAuth.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { parseBody, validationError } from "../_shared/validation.ts";
import { findSongRequestMission } from "../_shared/songRequest.ts";

const updateSchema = z.object({
  action: z.literal("update_status"),
  requestId: z.string().uuid("Invalid requestId"),
  status: z.enum(["pending", "played", "rejected"]),
});

Deno.serve(async (req) => {
  const headers = getCorsHeaders(req.headers.get("origin"));

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers });
  }

  const adminCheck = await requireAdmin(req.headers.get("authorization"));
  if ("error" in adminCheck) return adminCheck.error;

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  try {
    if (req.method === "GET") {
      const { data: requests, error } = await supabase
        .from("song_requests")
        .select("id, user_id, song_title, artist, message, status, created_at")
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) throw error;

      const userIds = [...new Set((requests ?? []).map((r) => r.user_id).filter(Boolean))];
      let profileMap: Record<string, { display_name?: string; email?: string }> = {};

      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, display_name, email")
          .in("id", userIds);

        profileMap = Object.fromEntries(
          (profiles ?? []).map((p) => [p.id, { display_name: p.display_name, email: p.email }]),
        );
      }

      const enriched = (requests ?? []).map((r) => ({
        ...r,
        listener_name: profileMap[r.user_id]?.display_name || profileMap[r.user_id]?.email || "Pendengar",
      }));

      return new Response(
        JSON.stringify({ success: true, requests: enriched }),
        { headers },
      );
    }

    if (req.method === "POST") {
      const rawBody = await req.text().catch(() => null);
      const parsed = parseBody(rawBody, updateSchema);
      if (!parsed.success) {
        return validationError(parsed.error, headers);
      }

      if (parsed.data.status === "played") {
        // Award the played-request mission through the same idempotent RPC the
        // RadioDJ status sync uses, then mirror the status back to the row.
        const mission = await findSongRequestMission();
        const { error: rpcError } = await supabase.rpc("mark_song_request_played", {
          p_request_id: parsed.data.requestId,
          p_mission_id: mission?.id ?? null,
          p_reward_vxp: mission?.reward ?? 0,
        });
        if (rpcError) throw rpcError;
      }

      const { data, error } = await supabase
        .from("song_requests")
        .update({ status: parsed.data.status })
        .eq("id", parsed.data.requestId)
        .select()
        .single();

      if (error) throw error;

      return new Response(
        JSON.stringify({ success: true, request: data }),
        { headers },
      );
    }

    return new Response(
      JSON.stringify({ success: false, error: "Method not allowed" }),
      { status: 405, headers },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        success: false,
        error: err instanceof Error ? err.message : String(err),
      }),
      { status: 500, headers },
    );
  }
});
