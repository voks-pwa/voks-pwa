import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export function NotFoundPage() {
  useDocumentTitle(
    "Halaman tidak ditemukan",
    "Halaman yang kamu cari tidak tersedia di Voks Next.",
  );

  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-[#bda752]">
        <Compass size={32} aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-xl font-black text-gray-900">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-2 max-w-xs text-sm text-gray-500">
        Tautan yang kamu buka mungkin sudah dipindahkan atau tidak lagi
        tersedia.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Link
          to="/"
          className="rounded-xl bg-[#9a8434] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#826f2a]"
        >
          Ke Beranda
        </Link>
        <Link
          to="/reward-store"
          className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
        >
          Buka Hadiah
        </Link>
      </div>
    </div>
  );
}
