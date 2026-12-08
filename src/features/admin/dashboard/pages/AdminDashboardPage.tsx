import { Activity } from "lucide-react";

import DashboardCards from "../components/DashboardCards";
import TopUsersTable from "../components/TopUsersTable";
import RecentActivity from "../components/RecentActivity";

import { useDashboard } from "../hooks/useDashboard";

export default function AdminDashboardPage() {
  const {
    data,
    isLoading,
    error,
  } = useDashboard();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-[#bda752]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-4 sm:p-6">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-600">
          Gagal memuat dashboard.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#bda752]/10">
          <Activity className="text-[#bda752]" size={22} />
        </div>
        <div>
          <h1 className="text-xl font-black sm:text-2xl">Admin Dashboard</h1>
          <p className="text-sm text-gray-500">
            Ringkasan status platform VOKS
          </p>
        </div>
      </div>

      <DashboardCards
        stats={data.stats}
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <TopUsersTable
            users={data.topUsers}
          />
        </div>

        <div>
          <RecentActivity
            activities={data.recentActivity}
          />
        </div>
      </div>
    </div>
  );
}