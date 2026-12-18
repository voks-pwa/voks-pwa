import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Check, Loader2, Music2, Search, Send } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { track } from "@/core/action-engine";
import { showToast } from "@/components/ui/showToast";

interface SongRequestCardProps {
  userId?: string;
}

interface CatalogSong {
  id: number;
  artist: string;
  title: string;
  album: string;
  duration: number;
  available: boolean;
}

async function invokeSongRequest<T>(body: Record<string, unknown>): Promise<{ data: T | null; error: string | null }> {
  const { data, error } = await supabase.functions.invoke<
    T & { success?: boolean; error?: string }
  >("song-request", { body });

  if (error) {
    let message = error.message;
    try {
      const response = (error as { context?: Response }).context;
      const payload = response ? await response.clone().json() : null;
      if (payload?.error) message = payload.error;
    } catch {
      // Keep the original error message when the response is not JSON.
    }
    return { data: null, error: message };
  }

  if (!data?.success) {
    return { data: null, error: data?.error ?? "Coba lagi beberapa saat lagi." };
  }

  return { data, error: null };
}

function formatDuration(seconds: number) {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  return `${minutes}:${String(total % 60).padStart(2, "0")}`;
}

export function SongRequestCard({ userId }: SongRequestCardProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CatalogSong[]>([]);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<CatalogSong | null>(null);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const searchSeq = useRef(0);

  useEffect(() => {
    if (!userId || selected) return;
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }

    const seq = ++searchSeq.current;
    setSearching(true);
    const timer = setTimeout(async () => {
      const { data, error } = await invokeSongRequest<{ songs: CatalogSong[] }>({
        action: "search",
        q,
      });
      if (seq !== searchSeq.current) return;
      setSearching(false);
      if (error) {
        setResults([]);
        showToast({ type: "error", title: "Gagal mencari lagu", message: error });
        return;
      }
      setResults(data?.songs ?? []);
    }, 350);

    return () => clearTimeout(timer);
  }, [query, userId, selected]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!userId) {
      showToast({ type: "info", title: "Login diperlukan", message: "Masuk dulu untuk request lagu." });
      return;
    }
    if (!selected) {
      showToast({ type: "info", title: "Pilih lagu", message: "Cari lalu pilih lagu dari katalog RadioDJ." });
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await invokeSongRequest<{ queued: boolean }>({
        action: "submit",
        songID: selected.id,
        message: message.trim() || undefined,
      });

      if (error) {
        showToast({ type: "error", title: "Gagal mengirim request", message: error });
        return;
      }

      track("SONG_REQUEST", userId, {
        song_title: selected.title,
        artist: selected.artist,
        song_id: selected.id,
      });

      setSelected(null);
      setQuery("");
      setResults([]);
      setMessage("");
      showToast({
        type: "success",
        title: "Request terkirim",
        message: `${selected.artist} - ${selected.title} sudah masuk antrian RadioDJ.`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!userId) {
    return (
      <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#8f792a]">
            <Music2 size={16} aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900">Request Lagu</h3>
            <p className="text-xs text-gray-500">Masuk dulu untuk request lagu ke penyiar on-air</p>
          </div>
        </div>
        <Link
          to="/login?redirect=/live"
          className="mt-3 flex w-full items-center justify-center rounded-xl bg-[#8f792a] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#776420]"
        >
          Masuk untuk request lagu
        </Link>
      </div>
    );
  }

  const q = query.trim();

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
          <p className="text-xs text-gray-500">Cari dan pilih lagu kesukaan kamu disini!</p>
        </div>
      </div>

      {selected ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#bda752]/40 bg-amber-50/50 px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-900">{selected.title}</p>
            <p className="truncate text-xs text-gray-500">
              {selected.artist} · {formatDuration(selected.duration)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelected(null);
              setResults([]);
            }}
            className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-[#8f792a] hover:bg-amber-100"
          >
            Ganti
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
          <input
            type="search"
            aria-label="Cari judul lagu atau artis"
            placeholder="Ketik judul lagu atau artis..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={100}
            className="w-full rounded-xl border border-gray-200 py-2 pl-9 pr-3 text-sm focus:border-[#bda752] focus:outline-none"
          />

          {q.length >= 2 && (
            <div className="mt-2 max-h-64 overflow-y-auto rounded-xl border border-gray-100 bg-white shadow-sm">
              {searching ? (
                <div className="flex items-center gap-2 px-3 py-2 text-xs text-gray-500">
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                  Mencari lagu...
                </div>
              ) : results.length === 0 ? (
                <p className="px-3 py-2 text-xs text-gray-500">
                  Lagu tidak ditemukan di katalog. Coba kata lain.
                </p>
              ) : (
                <ul>
                  {results.map((song) => (
                    <li key={song.id}>
                      <button
                        type="button"
                        disabled={!song.available}
                        onClick={() => {
                          setSelected(song);
                          setResults([]);
                        }}
                        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition hover:bg-amber-50/60 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-gray-900">{song.title}</span>
                          <span className="block truncate text-xs text-gray-500">{song.artist}</span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-xs text-gray-400">{formatDuration(song.duration)}</span>
                          {!song.available && (
                            <span className="block text-[10px] font-medium text-amber-700">Baru diputar / di antrian</span>
                          )}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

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
          disabled={submitting || !selected}
          aria-label="Kirim request lagu"
          className="flex items-center gap-1.5 rounded-xl bg-[#8f792a] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#776420] disabled:opacity-50"
        >
          {submitting ? <Loader2 size={16} className="animate-spin" /> : selected ? <Check size={16} /> : <Send size={16} />}
          <span>Kirim</span>
        </button>
      </div>
    </form>
  );
}
