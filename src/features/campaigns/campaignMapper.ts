import type { Campaign, WPCampaign } from "./types";

/**
 * ACF returns campaign fields inside groups (`campaign_information`,
 * `schedule`, `display`, `sponsor`). Older responses used flat keys, so every
 * read below keeps the flat value as a fallback.
 */

function pickBanner(wp: WPCampaign): string | null {
  const acfBanner =
    wp.acf?.sponsor?.campaign_banner ??
    wp.acf?.campaign_information?.campaign_banner ??
    wp.acf?.campaign_banner;

  if (typeof acfBanner === "string" && acfBanner.startsWith("http")) {
    return acfBanner;
  }

  const media = wp._embedded?.["wp:featuredmedia"]?.[0];
  if (!media) return null;
  return (
    media.media_details?.sizes?.medium_large?.source_url ??
    media.media_details?.sizes?.full?.source_url ??
    media.source_url ??
    null
  );
}

function pickThumbnail(wp: WPCampaign): string | null {
  const acfThumb =
    wp.acf?.sponsor?.campaign_thumbnail ??
    wp.acf?.campaign_information?.campaign_thumbnail ??
    wp.acf?.campaign_thumbnail;

  if (typeof acfThumb === "string" && acfThumb.startsWith("http")) {
    return acfThumb;
  }

  const media = wp._embedded?.["wp:featuredmedia"]?.[0];
  if (!media) return null;
  return media.source_url ?? null;
}

function stripHtml(html?: string): string {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, "").trim();
}

/** ACF REST can send booleans as `true`/`false`, `1`/`0`, or `"1"`/`"0"`. */
function toBool(value: unknown): boolean {
  if (typeof value === "string") {
    return value === "1" || value.toLowerCase() === "true";
  }
  if (typeof value === "number") return value !== 0;
  return Boolean(value);
}

function pickDescription(wp: WPCampaign): string | null {
  const content = stripHtml(wp.content?.rendered);
  if (content) return content;

  const fallback = wp.acf?.campaign_information?.description;
  return fallback ? stripHtml(fallback) : null;
}

function pickSubtitle(wp: WPCampaign): string | null {
  const subtitle = wp.acf?.campaign_information?.campaign_subtitle;
  return subtitle ? stripHtml(subtitle) : null;
}

function pickDeepLink(wp: WPCampaign): string | null {
  const flat = wp.acf?.deep_link;
  if (typeof flat === "string") return flat;

  return (
    wp.acf?.sponsor?.deep_link?.deep_link ??
    flat?.deep_link ??
    null
  );
}

export function mapCampaign(wp: WPCampaign): Campaign {
  const acf = wp.acf ?? {};
  const schedule = acf.schedule ?? {};
  const display = acf.display ?? {};
  const sponsor = acf.sponsor ?? {};

  return {
    id: wp.id,
    slug: wp.slug,
    title: stripHtml(wp.title?.rendered) || wp.slug,
    subtitle: pickSubtitle(wp),
    description: pickDescription(wp),
    banner_url: pickBanner(wp),
    thumbnail_url: pickThumbnail(wp),
    sponsor_name: sponsor.sponsor_name ?? acf.campaign_sponsor ?? null,
    campaign_type: acf.campaign_type ?? null,
    campaign_start: schedule.campaign_start ?? acf.campaign_start ?? null,
    campaign_end: schedule.campaign_end ?? acf.campaign_end ?? null,
    campaign_active: toBool(schedule.campaign_active ?? acf.campaign_active),
    featured: toBool(display.campaign_featured ?? acf.campaign_featured),
    priority: Number(display.campaign_priority ?? acf.campaign_priority ?? 0),
    theme_color: display.theme_color ?? acf.theme_color ?? null,
    deep_link: pickDeepLink(wp),
    status: "inactive",
  };
}
