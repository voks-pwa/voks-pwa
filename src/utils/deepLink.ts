import type { NavigateFunction } from "react-router-dom";

export interface DeepLinkConfig {
  open_mode?: string;
  deep_link?: {
    url?: string;
    target?: string;
  };
}

/**
 * Old links (WordPress promos, push notifications, campaign CTAs) still point
 * at paths that were renamed in Voks Next. Normalize them here so every entry
 * point lands on a route that exists.
 */
const LEGACY_ROUTES: Record<string, string> = {
  "/hadiah": "/reward-store",
  "/reward": "/reward-store",
  "/reward-store": "/reward-store",
  "/mission": "/missions",
  "/missions": "/missions",
  "/promo": "/promo",
};

/**
 * Turn an absolute app URL or an internal path into a router path.
 * Returns null for values that are neither (for example a bare mission slug),
 * so the caller can keep the old slug-based behaviour.
 */
function toInternalPath(url: string): string | null {
  let pathname: string;
  let search = "";
  let hash = "";

  if (/^https?:\/\//i.test(url)) {
    try {
      const parsed = new URL(url);
      pathname = parsed.pathname;
      search = parsed.search;
      hash = parsed.hash;
    } catch {
      return null;
    }
  } else if (url.startsWith("/")) {
    const match = url.match(/^([^?#]*)(\?[^#]*)?(#.*)?$/);
    pathname = match?.[1] ?? url;
    search = match?.[2] ?? "";
    hash = match?.[3] ?? "";
  } else {
    return null;
  }

  const normalized = pathname.replace(/\/+$/, "") || "/";
  return (LEGACY_ROUTES[normalized] ?? normalized) + search + hash;
}

export function handleDeepLink(
  navigate: NavigateFunction,
  config: DeepLinkConfig,
): void {
  const mode = config.open_mode;
  const url = config.deep_link?.url;
  const target = config.deep_link?.target;

  if (!url) {
    console.warn("Deep link url is empty", config);
    return;
  }

  const internalPath = toInternalPath(url);

  switch (mode) {
    case "External URL":
      window.open(url, target || "_blank", "noopener,noreferrer");
      break;
    case "Internal Route":
      navigate(internalPath ?? url);
      break;
    case "Mission":
      navigate(
        internalPath?.startsWith("/missions")
          ? internalPath
          : `/missions/${encodeURIComponent(url)}`,
      );
      break;
    case "Reward":
      navigate("/reward-store");
      break;
    case "Podcast":
      navigate(
        internalPath?.startsWith("/plus")
          ? internalPath
          : `/plus/${encodeURIComponent(url)}`,
      );
      break;
    default:
      navigate(internalPath ?? url);
      break;
  }
}
