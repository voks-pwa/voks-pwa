import { Loader2, AlertCircle, Target, CalendarCheck, Megaphone, Radio, Gift, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { useMissionProgress } from "@/hooks/useMissionProgress";
import { useMissions } from "@/hooks/useMissions";
import { useProfile } from "@/features/profile/hooks/useProfile";
import { MissionCard } from "./MissionCard";
import type { MissionConfig, MissionProgress } from "../services/missionTypes";
import { deriveMissionState } from "../services/missionStateMachine";
import { calculateProfileCompletion } from "@/features/profile/utils/profileCompletion";

const VISIBLE_STATES = new Set(["NOT_STARTED", "IN_PROGRESS", "READY_TO_CLAIM"]);

function getMissionState(
  mission: MissionConfig,
  progress?: MissionProgress
): string {
  return deriveMissionState(mission, progress ?? null);
}

function EmptyMissionsCTA({ allCompleted }: { allCompleted?: boolean }) {
  return (
    <div className="rounded-3xl border border-amber-100 bg-gradient-to-br from-white via-amber-50/40 to-white p-6 text-center shadow-sm">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100/70 text-[#8f792a]">
        <Target className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-3 text-base font-bold text-gray-900">
        {allCompleted ? "Semua misi aktif sudah selesai!" : "Kumpulkan VXP dari Aktivitas Harian"}
      </h3>
      <p className="mt-1 text-xs text-gray-600">
        Dengarkan siaran langsung, request lagu di Live Studio, atau ajak teman bergabung untuk mendapatkan lebih banyak poin.
      </p>
      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Link
          to="/live"
          className="flex items-center justify-center gap-1.5 rounded-xl bg-[#8f792a] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#776420]"
        >
          <Radio size={14} aria-hidden="true" />
          Dengar Live (+1 VXP/mnt)
        </Link>
        <Link
          to="/reward-store"
          className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-white px-3 py-2.5 text-xs font-semibold text-[#8f792a] transition hover:bg-amber-50"
        >
          <Gift size={14} aria-hidden="true" />
          Lihat Reward Store
        </Link>
        <Link
          to="/profile"
          className="flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
        >
          <Users size={14} aria-hidden="true" />
          Ajak Teman (Referral)
        </Link>
      </div>
    </div>
  );
}

function MissionSection({
  title,
  icon: Icon,
  items,
  progress,
  emptyText,
}: {
  title: string;
  icon: typeof CalendarCheck;
  items: MissionConfig[];
  progress: MissionProgress[];
  emptyText: string;
}) {
  if (!items.length) return null;
  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <Icon size={16} className="text-[#8f792a]" />
        <h3 className="text-sm font-bold text-gray-900">{title}</h3>
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">{items.length}</span>
      </div>
      <div className="space-y-3">
        {items.map((mission) => {
          const state = progress.find((p) => p.mission_id === mission.id);
          return <MissionCard key={mission.id} mission={mission} progress={state} />;
        })}
      </div>
      {items.length === 0 && <p className="text-sm text-gray-500">{emptyText}</p>}
    </div>
  );
}

export function MissionList(){
  const { data: profile } = useProfile()
  const { data: missions = [], isLoading: missionsLoading, isError: missionsError } = useMissions();
  const { data: progress = [] } = useMissionProgress();

  if (missionsLoading) {
    return (
      <div className="flex h-32 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#bda752]" />
      </div>
    );
  }

  if (missionsError) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl bg-white p-8 text-center shadow-sm">
        <AlertCircle className="h-8 w-8 text-red-400" />
        <p className="text-sm text-gray-500">
          Failed to load missions
        </p>
      </div>
    );
  }

  if (!missions.length) {
    return <EmptyMissionsCTA />;
  }

  const sorted = [...missions].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));

  const progressMap = new Map(
    progress.map((p: MissionProgress) => [p.mission_id, p])
  );

  const profileCompleted = profile ? calculateProfileCompletion(profile) >= 100 : false

  const states = VISIBLE_STATES;
  const visible = sorted.filter((mission: MissionConfig) => {
    const state = getMissionState(mission, progressMap.get(mission.id));
    if (mission.action === "checkin" || mission.action === "song_request_played") {
      return state === "CLAIMED" || states.has(state);
    }
    if (mission.action === "profile" && profileCompleted) return false
    return states.has(state);
  });

  if (!visible.length) {
    return <EmptyMissionsCTA allCompleted />;
  }

  // Shopee-style grouping: Daily vs Campaign sponsor (WP campaignSlug) vs Sekali
  const daily = visible.filter((m) => m.type === "daily" || m.action === "checkin" || m.action === "song_request_played");
  const campaign = visible.filter((m) => !!m.campaignSlug);
  const campaignIds = new Set(campaign.map((m) => m.id));
  const dailyIds = new Set(daily.map((m) => m.id));
  const once = visible.filter((m) => !dailyIds.has(m.id) && !campaignIds.has(m.id));

  return (
    <div className="space-y-6">
      <MissionSection title="Misi Harian" icon={CalendarCheck} items={daily} progress={progress} emptyText="Tidak ada misi harian" />
      {campaign.length > 0 && (
        <MissionSection title="Misi Campaign Sponsor" icon={Megaphone} items={campaign} progress={progress} emptyText="Tidak ada campaign" />
      )}
      <MissionSection title="Misi Sekali & Lainnya" icon={Target} items={once} progress={progress} emptyText="Tidak ada misi" />
    </div>
  );
}
