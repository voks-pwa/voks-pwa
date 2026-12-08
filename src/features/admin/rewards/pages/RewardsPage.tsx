import { useState } from "react";
import { ShoppingBag, Gift, BarChart4 } from "lucide-react";

import { RewardsCatalogPage } from "@/features/admin/rewards-crud/pages/RewardsCatalogPage";
import RewardRedemptionsPage from "@/features/admin/rewards/pages/RewardRedemptionsPage";
import { RewardAnalyticsPage } from "@/features/admin/reward-analytics/pages/RewardAnalyticsPage";

const TABS = [
  { key: "catalog", label: "Catalog", icon: ShoppingBag },
  { key: "redemptions", label: "Redemptions", icon: Gift },
  { key: "analytics", label: "Analytics", icon: BarChart4 },
];

export default function RewardsPage() {
  const [activeTab, setActiveTab] = useState("catalog");

  return (
    <div className="p-4 sm:p-6">
      <h1 className="mb-4 text-2xl font-black sm:text-3xl">Rewards</h1>

      <div className="mb-4 flex gap-1 overflow-x-auto rounded-2xl bg-gray-100 p-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition ${
                activeTab === tab.key
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "catalog" && <RewardsCatalogPage />}
      {activeTab === "redemptions" && <RewardRedemptionsPage />}
      {activeTab === "analytics" && <RewardAnalyticsPage />}
    </div>
  );
}