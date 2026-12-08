import { useState, type FormEvent } from "react";
import { Music2, Send, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { track } from "@/core/action-engine";
import { showToast } from "@/components/ui/showToast";

interface SongRequestCardProps {
  userId?: string;
}

export function SongRequestCard({ userId }: SongRequestCardProps) {
  const [songTitle, setSongTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!userId) {
      showToast({ type: "info", title: "Login diperlukan", message: "Masuk dulu untuk request lagu." });
      return;
    }

    const cleanTitle = songTitle.trim();
    const cleanArtist = artist.trim();
    if (cleanTitle.length < 2 || !cleanArtist) {
      showToast({ type: "error", title: "Lengkapi data", message: "Isi judul lagu dan nama artis." });
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke<{ success?: boolean; error?: string }>(
        "song-request",
        {
          body: {
            songTitle: cleanTitle,
            artist: cleanArtist,
            message: message.trim() || undefined,
          },
        },
      );

      if (error || !data?.success) {
        showToast({
          type: "error",
          title: "Gagal mengirim request",
          message: data?.error || error?.message || "Coba lagi beberapa saat lagi.",
        });
        return;
      }

      track("SONG_REQUEST", userId, {
        song_title: cleanTitle,
        artist: cleanArtist,
      });

      setSongTitle("");
      setArtist("");
      setMessage("");
      showToast({
        type: "success",
        title: "Request terkirim",
        message: "Permintaan lagu kamu sudah masuk ke studio Voks Next.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
    >
      <div className="mb-3 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#8f792a]">
          <Music2 size={16} aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-gray-900">Request Lagu</h3>
          <p className="text-xs text-gray-500">Kirim lagu favoritmu ke penyiar on-air</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input
          type="text"
          aria-label="Judul lagu"
          placeholder="Judul lagu..."
          value={songTitle}
          onChange={(e) => setSongTitle(e.target.value)}
          maxLength={120}
          className="rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#bda752] focus:outline-none"
        />
        <input
          type="text"
          aria-label="Nama artis"
          placeholder="Nama artis..."
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
          maxLength={120}
          className="rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#bda752] focus:outline-none"
        />
      </div>

      <div className="mt-2 flex gap-2">
        <input
          type="text"
          aria-label="Pesan untuk penyiar"
          placeholder="Salam atau pesan singkat (opsional)..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={300}
          className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#bda752] focus:outline-none"
        />
        <button
          type="submit"
          disabled={submitting}
          aria-label="Kirim request lagu"
          className="flex items-center gap-1.5 rounded-xl bg-[#8f792a] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#776420] disabled:opacity-50"
        >
          {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          <span>Kirim</span>
        </button>
      </div>
    </form>
  );
}
