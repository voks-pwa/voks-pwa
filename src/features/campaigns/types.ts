export type CampaignStatus =
  | "upcoming"
  | "running"
  | "ending_soon"
  | "ended"
  | "archived"
  | "hidden"
  | "inactive";

export interface WPCampaign {
  id: number;
  slug: string;
  title: {
    rendered: string;
  };
  content?: {
    rendered: string;
  };
  acf?: {
    /* Grouped schema used by the campaign ACF fields. */
    campaign_information?: {
      campaign_name?: string;
      campaign_subtitle?: string;
      description?: string;
      campaign_banner?: number | string;
      campaign_thumbnail?: number | string;
    };
    schedule?: {
      campaign_start?: string;
      campaign_end?: string;
      campaign_active?: boolean | number | string;
      countdown?: boolean;
    };
    display?: {
      campaign_featured?: boolean | number | string;
      campaign_priority?: number | string;
      theme_color?: string;
    };
    sponsor?: {
      sponsor_name?: string;
      sponsor_logo?: number | string;
      sponsor_website?: string;
      campaign_banner?: number | string;
      campaign_thumbnail?: number | string;
      landing?: { cta_button?: string; cta_url?: string };
      deep_link?: { open_mode?: string; deep_link?: string };
    };

    /* Legacy flat keys, still returned by older responses. */
    campaign_start?: string;
    campaign_end?: string;
    campaign_active?: boolean;
    campaign_featured?: boolean;
    campaign_priority?: number;
    campaign_banner?: number | string;
    campaign_thumbnail?: number | string;
    campaign_sponsor?: string;
    campaign_type?: string;
    theme_color?: string;
    deep_link?: string | { open_mode?: string; deep_link?: string };
  };
  _embedded?: {
    "wp:featuredmedia"?: Array<{
      source_url: string;
      media_details?: {
        sizes?: {
          medium_large?: { source_url: string };
          full?: { source_url: string };
        };
      };
    }>;
  };
}

export interface Campaign {
  id: number;
  slug: string;
  title: string;
  subtitle?: string | null;
  description: string | null;
  banner_url: string | null;
  thumbnail_url: string | null;
  sponsor_name: string | null;
  campaign_type: string | null;
  campaign_start: string | null;
  campaign_end: string | null;
  campaign_active: boolean;
  featured: boolean;
  priority: number;
  theme_color: string | null;
  deep_link: string | null;
  status: CampaignStatus;
}

export interface CampaignListFilter {
  onlyActive?: boolean;
  now?: Date;
}
