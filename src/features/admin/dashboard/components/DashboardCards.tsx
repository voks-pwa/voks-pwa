import {
  Users,
  Star,
  Target,
  Gift,
  CalendarCheck,
  Clock,
  CalendarPlus,
  CalendarRange,
  Radio,
  Headphones,
  Megaphone,
  Bell,
  Award,
  BadgeCheck,
  Podcast,
  TrendingUp,
} from "lucide-react";

import type { DashboardStats } from "../types/dashboard";

interface Props {
  stats: DashboardStats;
}

interface CardDef {
  slug: string;
  title: string;
  value: number;
  icon: typeof Users;
  // Tailwind-safe accent (solid + soft badge)
  iconClass: string;
  accentClass: string;
  trend?: string;
}

export default function DashboardCards({ stats }: Props) {
  const safe = (v: unknown): number => {
    const n = Number(v ?? 0);
    return Number.isFinite(n) ? n : 0;
  };

  const cards: CardDef[] = [
    {
      slug: "total-users",
      title: "Total Users",
      value: safe(stats.users),
      icon: Users,
      iconClass: "bg-blue-50 text-blue-600",
      accentClass: "text-blue-600",
    },
    {
      slug: "transactions",
      title: "Transactions",
      value: safe(stats.transactions),
      icon: Star,
      iconClass: "bg-amber-50 text-amber-600",
      accentClass: "text-amber-600",
    },
    {
      slug: "missions-completed",
      title: "Missions Completed",
      value: safe(stats.completedMissions),
      icon: Target,
      iconClass: "bg-emerald-50 text-emerald-600",
      accentClass: "text-emerald-600",
    },
    {
      slug: "reward-redemptions",
      title: "Reward Redemptions",
      value: safe(stats.rewardRedemptions),
      icon: Gift,
      iconClass: "bg-pink-50 text-pink-600",
      accentClass: "text-pink-600",
    },
    {
      slug: "missions-today",
      title: "Missions Today",
      value: safe(stats.missionsToday),
      icon: CalendarCheck,
      iconClass: "bg-teal-50 text-teal-600",
      accentClass: "text-teal-600",
      trend: "Hari ini",
    },
    {
      slug: "redeemed-today",
      title: "Redeemed Today",
      value: safe(stats.redemptionsToday),
      icon: Clock,
      iconClass: "bg-violet-50 text-violet-600",
      accentClass: "text-violet-600",
      trend: "Hari ini",
    },
    {
      slug: "new-users-7d",
      title: "New Users (7d)",
      value: safe(stats.usersThisWeek),
      icon: CalendarPlus,
      iconClass: "bg-cyan-50 text-cyan-600",
      accentClass: "text-cyan-600",
      trend: "7 hari terakhir",
    },
    {
      slug: "new-users-30d",
      title: "New Users (30d)",
      value: safe(stats.usersThisMonth),
      icon: CalendarRange,
      iconClass: "bg-indigo-50 text-indigo-600",
      accentClass: "text-indigo-600",
      trend: "30 hari terakhir",
    },
    {
      slug: "current-listeners",
      title: "Current Listeners",
      value: safe(stats.currentListeners),
      icon: Headphones,
      iconClass: "bg-sky-50 text-sky-600",
      accentClass: "text-sky-600",
      trend: "Live sekarang",
    },
    {
      slug: "pending-broadcasts",
      title: "Pending Broadcasts",
      value: safe(stats.pendingBroadcasts),
      icon: Radio,
      iconClass: "bg-rose-50 text-rose-600",
      accentClass: "text-rose-600",
      trend: "Menunggu kirim",
    },
    {
      slug: "total-broadcasts",
      title: "Total Broadcasts",
      value: safe(stats.totalBroadcasts),
      icon: Radio,
      iconClass: "bg-orange-50 text-orange-600",
      accentClass: "text-orange-600",
    },
    {
      slug: "notifications-sent",
      title: "Notifications Sent",
      value: safe(stats.totalNotifications),
      icon: Bell,
      iconClass: "bg-fuchsia-50 text-fuchsia-600",
      accentClass: "text-fuchsia-600",
    },
    {
      slug: "unique-redeemers",
      title: "Unique Redeemers",
      value: safe(stats.totalRewards),
      icon: Award,
      iconClass: "bg-purple-50 text-purple-600",
      accentClass: "text-purple-600",
    },
    {
      slug: "total-missions-completed",
      title: "Total Completions",
      value: safe(stats.totalMissionsCompleted),
      icon: BadgeCheck,
      iconClass: "bg-lime-50 text-lime-600",
      accentClass: "text-lime-600",
    },
    {
      slug: "podcasts",
      title: "Podcasts",
      value: safe(stats.podcastCount),
      icon: Podcast,
      iconClass: "bg-slate-100 text-slate-600",
      accentClass: "text-slate-600",
    },
    {
      slug: "promos-running",
      title: "Promos Running",
      value: safe(stats.promoCount),
      icon: Megaphone,
      iconClass: "bg-red-50 text-red-600",
      accentClass: "text-red-600",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <div
            key={card.slug}
            className="group relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
          >
            {/* Subtle accent top edge */}
            <div
              className={`absolute inset-x-0 top-0 h-0.5 ${card.accentClass.replace("text-", "bg-")}/40`}
            />

            <div className="flex items-start justify-between">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.iconClass}`}>
                <Icon size={20} />
              </div>
              {card.trend && (
                <span className="flex items-center gap-1 text-[10px] font-medium text-gray-400">
                  <TrendingUp size={11} />
                  {card.trend}
                </span>
              )}
            </div>

            <p className={`mt-4 text-2xl font-black tabular-nums tracking-tight ${card.accentClass}`}>
              {card.value.toLocaleString()}
            </p>

            <p className="mt-0.5 truncate text-xs font-medium text-gray-500">
              {card.title}
            </p>
          </div>
        );
      })}
    </div>
  );
}