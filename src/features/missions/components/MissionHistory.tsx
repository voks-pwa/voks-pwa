import { useMemo, useState } from "react";
import { History, Loader2, CheckCircle2, Trophy, Clock, Target, ArrowUpDown, ChevronDown, ChevronUp } from "lucide-react";
import { useMissions } from "@/hooks/useMissions";
import { useAuth } from "@/features/auth/useAuth";
import { getUserMissionCompletions } from "../repositories/missionCompletionRepository";
import { useQuery } from "@tanstack/react-query";

type PeriodFilter = "all" | "7d" | "30d";
type SortOrder = "newest" | "oldest";

const INITIAL_LIMIT = 5;

export function MissionHistory() {
  const { user } = useAuth();
  const { data: missions = [], isLoading: missionsLoading } = useMissions();
  const [period, setPeriod] = useState<PeriodFilter>("7d");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [expanded, setExpanded] = useState(false);
  const [nowMs] = useState(() => Date.now());

  const { data: completions = [], isLoading: completionsLoading } = useQuery({
    queryKey: ["mission-completions", user?.id],
    enabled: !!user,
    queryFn: () => getUserMissionCompletions(user!.id),
  });

  const missionMap = useMemo(
    () => new Map(missions.map((m) => [m.id, m])),
    [missions],
  );

  const filteredAndSorted = useMemo(() => {
    const maxAgeMs =
      period === "7d"
        ? 7 * 24 * 60 * 60 * 1000
        : period === "30d"
          ? 30 * 24 * 60 * 60 * 1000
          : null;

    const list = completions.filter((item) => {
      if (!maxAgeMs || !item.completed_at) return true;
      return nowMs - new Date(item.completed_at).getTime() <= maxAgeMs;
    });

    return [...list].sort((a, b) => {
      const ta = a.completed_at ? new Date(a.completed_at).getTime() : 0;
      const tb = b.completed_at ? new Date(b.completed_at).getTime() : 0;
      return sortOrder === "newest" ? tb - ta : ta - tb;
    });
  }, [completions, period, sortOrder, nowMs]);

  if (missionsLoading || completionsLoading) {
    return (
      <section className="mt-10">
        <div className="mb-4 flex items-center gap-2">
          <History size={18} className="text-[#8f792a]" />
          <h2 className="font-bold">Mission History</h2>
        </div>
        <div className="flex h-20 items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-[#bda752]" />
        </div>
      </section>
    );
  }

  const visibleItems = expanded
    ? filteredAndSorted
    : filteredAndSorted.slice(0, INITIAL_LIMIT);

  return (
    <section className="mt-10">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History size={18} className="text-[#8f792a]" aria-hidden="true" />
          <h2 className="font-bold text-gray-900">Mission History</h2>
          {filteredAndSorted.length > 0 && (
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">
              {filteredAndSorted.length}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setSortOrder((prev) => (prev === "newest" ? "oldest" : "newest"))}
          className="flex items-center gap-1 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
        >
          <ArrowUpDown size={12} aria-hidden="true" />
          {sortOrder === "newest" ? "Terbaru" : "Terlama"}
        </button>
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        {(
          [
            { key: "7d", label: "7 Hari Terakhir" },
            { key: "30d", label: "30 Hari" },
            { key: "all", label: "Semua" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setPeriod(tab.key);
              setExpanded(false);
            }}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              period === tab.key
                ? "bg-[#8f792a] text-white"
                : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {visibleItems.length === 0 ? (
          <div className="rounded-2xl bg-white p-5 text-center text-sm text-gray-500 shadow-sm">
            {completions.length === 0
              ? "Belum ada misi yang diklaim."
              : "Tidak ada riwayat misi pada rentang waktu ini."}
          </div>
        ) : (
          visibleItems.map((item) => {
            const mission = missionMap.get(item.mission_id);
            return (
              <div
                key={`${item.mission_id}-${item.completed_at}`}
                className="rounded-2xl bg-white p-3.5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50">
                      <Trophy size={16} className="text-[#8f792a]" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-800">
                        {mission?.title ?? "Mission"}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                        {item.completed_at && (
                          <span className="flex items-center gap-1 text-xs text-gray-500">
                            <Clock size={11} aria-hidden="true" />
                            {new Date(item.completed_at).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        )}
                        {mission?.type && (
                          <span className="flex items-center gap-1 text-xs text-gray-500 capitalize">
                            <Target size={11} aria-hidden="true" />
                            {mission.type}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <CheckCircle2 size={14} className="text-emerald-600" aria-hidden="true" />
                    <span className="text-xs font-bold text-emerald-700">
                      +{item.reward_vxp ?? 0} VXP
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {filteredAndSorted.length > INITIAL_LIMIT && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
        >
          {expanded ? (
            <>
              <ChevronUp size={14} aria-hidden="true" />
              Tampilkan Lebih Ringkas
            </>
          ) : (
            <>
              <ChevronDown size={14} aria-hidden="true" />
              Lihat Semua ({filteredAndSorted.length})
            </>
          )}
        </button>
      )}
    </section>
  );
}
