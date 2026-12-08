import { createClient } from "npm:@supabase/supabase-js@2";
import { requireAdmin } from "../_shared/adminAuth.ts";
import { getCorsHeaders } from "../_shared/cors.ts";

const WP_API_URL = Deno.env.get("WP_API_URL") ?? "https://voksradio.com/wp-json/wp/v2";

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
    const wpRes = await fetch(`${WP_API_URL}/reward?_embed&per_page=100`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10000),
    });

    if (!wpRes.ok) {
      throw new Error(`WordPress returned ${wpRes.status}`);
    }

    const wpRewards = (await wpRes.json()) as Array<{
      id: number;
      slug: string;
      title?: { rendered?: string };
      acf?: Record<string, unknown>;
      _embedded?: { "wp:featuredmedia"?: Array<{ source_url?: string }> };
    }>;

    const entries = wpRewards.map((wp) => ({
      id: wp.id,
      slug: wp.slug,
      title: wp.title?.rendered ?? (wp.acf?.reward_name as string) ?? "",
      subtitle: (wp.acf?.reward_subtitle as string) ?? null,
      description: (wp.acf?.reward_description as string) ?? null,
      image_url: wp._embedded?.["wp:featuredmedia"]?.[0]?.source_url ?? null,
      delivery_type: (wp.acf?.reward_delivery_type as string) ?? "digital",
      reward_category: (wp.acf?.reward_code_type as string) ?? "",
      sponsor: (wp.acf?.reward_badge as string) ?? null,
      terms: (wp.acf?.reward_terms as string) ?? null,
      delivery_notes: (wp.acf?.reward_delivery_notes as string) ?? null,
      bonus_vxp: Number(wp.acf?.reward_bonus_vxp ?? 0),
      campaign_slug: (wp.acf?.reward_campaign_slug as string) ?? null,
      required_badge: (wp.acf?.reward_required_badge as string) ?? null,
      required_achievement: (wp.acf?.reward_required_achievement as string) ?? null,
      vip_only: Boolean(wp.acf?.reward_vip_only ?? false),
      synced_at: new Date().toISOString(),
    }));

    if (entries.length > 0) {
      const { error: upsertError } = await supabase
        .from("rewards_catalog")
        .upsert(entries, { onConflict: "id" });

      if (upsertError) throw upsertError;
    }

    return new Response(
      JSON.stringify({ success: true, catalog: entries.length, inventory: entries.length, failed: false }),
      { headers },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        success: false,
        catalog: 0,
        inventory: 0,
        failed: true,
        error: err instanceof Error ? err.message : String(err),
      }),
      { status: 500, headers },
    );
  }
});
