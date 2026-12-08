import { useEffect, useState } from "react";
import { RefreshCw, X } from "lucide-react";
import { registerSW } from "virtual:pwa-register";

export function PwaUpdatePrompt() {
  const [updateFn, setUpdateFn] = useState<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    if (import.meta.env.DEV) return;
    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        setUpdateFn(() => updateSW);
      },
    });
  }, []);

  if (!updateFn) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-4 right-4 z-[9998] mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-white px-4 py-3 shadow-xl sm:bottom-6"
    >
      <div className="min-w-0">
        <p className="text-sm font-bold text-gray-900">Pembaruan tersedia</p>
        <p className="text-xs text-gray-600">Muat ulang untuk memakai versi terbaru Voks Next.</p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => void updateFn(true)}
          className="flex items-center gap-1.5 rounded-xl bg-[#8f792a] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#776420]"
        >
          <RefreshCw size={14} aria-hidden="true" />
          Muat Ulang
        </button>
        <button
          type="button"
          aria-label="Tutup pemberitahuan pembaruan"
          onClick={() => setUpdateFn(null)}
          className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100"
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
