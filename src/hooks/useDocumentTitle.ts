import { useEffect } from "react";

const DEFAULT_TITLE = "Voks Next — New Experience Transformation";

function setMeta(selector: string, content: string) {
  const el = document.querySelector(selector);
  if (el) el.setAttribute("content", content);
}

export function useDocumentTitle(title: string, description?: string, image?: string) {
  useEffect(() => {
    const fullTitle = title ? `${title} — Voks Next` : DEFAULT_TITLE;
    document.title = fullTitle;
    setMeta('meta[property="og:title"]', fullTitle);

    if (description) {
      setMeta('meta[name="description"]', description);
      setMeta('meta[property="og:description"]', description);
    }

    if (image) {
      setMeta('meta[property="og:image"]', image);
    }
  }, [title, description, image]);
}
