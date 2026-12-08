import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Music2, RefreshCw, Check, X, Search, Clock } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { showToast } from "@/components/ui/showToast";

interface SongRequestItem {
  id: string;
  user_id: string;
  listener_name: string;
  song_title: string;
  artist: string;
  message: string | null;
  status: "pending" | "played" | "rejected";
  created_at: string;
}

type StatusFilter = "all" | "pending" | "played" | "rejected";

const STATUS_BADGE: Record<SongRequestItem["status"], string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  played: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
};

const STATUS_LABEL: Record<SongRequestItem["status"], string> = {
  pending: "Pending",
  played: "Diputar",
  rejected: "Ditolak",
};

export function SongRequestsPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");

  const { data: requests = [], isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["admin", "song-requests"],
    retry: 1,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke<{
        success?: boolean;
        requests?: SongRequestItem[];
        error?: string;
      }>("admin-song-requests", { method: "GET" });

      if (error || !data?.success) {
        throw new Error(data?.error || error?.message || "Failed to load song requests");
      }
      return data.requests ?? [];
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ requestId, status }: { requestId: string; status: "played" | "rejected" }) => {
      const { data, error } = await supabase.functions.invoke<{ success?: boolean; error?: string }>(
        "admin-song-requests",
        {
          body: {
            action: "update_status",
            requestId,
            status,
          },
        },
      );
      if (error || !data?.success) {
        throw new Error(data?.error || error?.message || "Failed to update request");
      }
    },
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "song-requests"] });
      showToast({
        type: "success",
        title: vars.status === "played" ? "Ditandai sudah diputar" : "Request ditolak",
      });
    },
    onError: (err) => {
      showToast({
        type: "error",
        title: "Gagal memperbarui status",
        message: err instanceof Error ? err.message : "Coba lagi.",
      });
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (filter !== "all" && r.status !== filter) return false;
      if (!q) return true;
      return (
        r.song_title.toLowerCase().includes(q) ||
        r.artist.toLowerCase().includes(q) ||
        r.listener_name.toLowerCase().includes(q) ||
        (r.message ?? "").toLowerCase().includes(q)
      );
    });
  }, [requests, filter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-[#8f792a]">
            <Music2 size={20} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Request Lagu Pendengar</h1>
            <p className="text-xs text-gray-500">Daftar permintaan lagu dari Live Studio untuk dibaca penyiar</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={15} className={isFetching ? "animate-spin" : ""} aria-hidden="true" />
          Muat Ulang
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(["all", "pending", "played", "rejected"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === key
                  ? "bg-[#8f792a] text-white"
                  : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
              }`}
            >
              {key === "all" ? "Semua" : STATUS_LABEL[key]}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
          <input
            type="search"
            aria-label="Cari request lagu"
            placeholder="Cari lagu, artis, pendengar..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#bda752] focus:outline-none"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center text-sm text-gray-500">
          Memuat daftar request lagu...
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center text-sm text-red-700">
          Gagal memuat request lagu. Pastikan Anda login sebagai admin.
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center text-sm text-gray-500">
          Belum ada request lagu yang sesuai.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-gray-900">{item.song_title}</span>
                  <span className="text-xs text-gray-500">oleh {item.artist}</span>
                  <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[item.status]}`}>
                    {STATUS_LABEL[item.status]}
                  </span>
                </div>

                {item.message && (
                  <p className="text-sm text-gray-700">&ldquo;{item.message}&rdquo;</p>
                )}

                <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                  <span>Dari: {item.listener_name}</span>
                  <span className="flex items-center gap-1">
                    <Clock size={12} aria-hidden="true" />
                    {new Date(item.created_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}
                  </span>
                </div>
              </div>

              {item.status === "pending" && (
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={updateStatus.isPending}
                    onClick={() => updateStatus.mutate({ requestId: item.id, status: "played" })}
                    className="flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Check size={14} aria-hidden="true" />
                    Tandai Diputar
                  </button>
                  <button
                    type="button"
                    disabled={updateStatus.isPending}
                    onClick={() => updateStatus.mutate({ requestId: item.id, status: "rejected" })}
                    className="flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <X size={14} aria-hidden="true" />
                    Tolak
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
