import { useState } from "react";
import { Outlet, NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Star,
  Target,
  Gift,
  ShoppingBag,
  BarChart3,
  Megaphone,
  Settings,
  Flag,
  Coins,
  Store,
  CreditCard,
  CalendarClock,
  Bell,
  FileSpreadsheet,
  Bot,
  BookOpen,
  Activity,
  ToggleLeft,
  Shield,
  Menu,
  X,
  Music2,
} from "lucide-react";

const menus = [
  {
    title: "Dashboard",
    icon: LayoutDashboard,
    to: "/admin",
  },
  {
    title: "Campaigns",
    icon: Flag,
    to: "/admin/campaigns",
  },
  {
    title: "Users",
    icon: Users,
    to: "/admin/users",
  },
  {
    title: "Transactions",
    icon: Star,
    to: "/admin/transactions",
  },
  {
    title: "Missions",
    icon: Target,
    to: "/admin/missions",
  },
  {
    title: "Rewards",
    icon: Gift,
    to: "/admin/rewards",
  },
  {
    title: "Analytics",
    icon: BarChart3,
    to: "/admin/analytics",
  },
  {
    title: "Reporting",
    icon: FileSpreadsheet,
    to: "/admin/analytics/reporting",
  },
  {
    title: "Commerce",
    icon: Store,
    to: "/admin/commerce",
  },
  {
    title: "Payments",
    icon: CreditCard,
    to: "/admin/payments",
  },
  {
    title: "Broadcast",
    icon: Megaphone,
    to: "/admin/broadcast",
  },
  {
    title: "Request Lagu",
    icon: Music2,
    to: "/admin/song-requests",
  },
  {
    title: "Notification",
    icon: Bell,
    to: "/admin/notification",
  },
  {
    title: "Settings",
    icon: Settings,
    to: "/admin/settings",
  },
];

const systemMenus = [
  {
    title: "Operations",
    icon: Activity,
    to: "/admin/system",
  },
  {
    title: "Economy",
    icon: Coins,
    to: "/admin/economy",
  },
  {
    title: "Automation",
    icon: CalendarClock,
    to: "/admin/automation",
  },
  {
    title: "Feature Flags",
    icon: ToggleLeft,
    to: "/admin/feature-flags",
  },
  {
    title: "Audit Log",
    icon: Shield,
    to: "/admin/audit",
  },
  {
    title: "Knowledge Base",
    icon: BookOpen,
    to: "/admin/knowledge",
  },
  {
    title: "AI & Recommendation",
    icon: Bot,
    to: "/admin/recommendation",
  },
];

const BOTTOM_NAV = [
  { title: "Dashboard", icon: LayoutDashboard, to: "/admin", end: true },
  { title: "Users", icon: Users, to: "/admin/users", end: false },
  { title: "Analytics", icon: BarChart3, to: "/admin/analytics", end: false },
  { title: "Commerce", icon: ShoppingBag, to: "/admin/commerce", end: false },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const [systemOpen, setSystemOpen] = useState(false);

  const handleNavigate = () => {
    onNavigate?.();
  };

  return (
    <>
      <div className="flex items-center justify-between border-b border-white/10 p-6">
        <div>
          <h1 className="text-3xl font-black">VOKS</h1>
          <p className="mt-1 text-sm text-white/60">Admin Panel</p>
        </div>
      </div>

      <nav className="space-y-1 p-3">
        {menus.map((menu) => {
          const Icon = menu.icon;
          return (
            <NavLink
              key={menu.to}
              to={menu.to}
              end={menu.to === "/admin"}
              onClick={handleNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-4 py-3 transition ${
                  isActive
                    ? "bg-[#bda752] text-white shadow-lg"
                    : "text-white/80 hover:bg-white/10"
                }`
              }
            >
              <Icon size={19} />
              <span className="text-sm font-semibold">{menu.title}</span>
            </NavLink>
          );
        })}

        {/* System group (collapsible) */}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setSystemOpen((v) => !v)}
            className="flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold text-white/60 transition hover:bg-white/10"
          >
            <span className="flex items-center gap-3">
              <Activity size={19} />
              System
            </span>
            <span className={`transition-transform ${systemOpen ? "rotate-180" : ""}`}>
              ▾
            </span>
          </button>
          {systemOpen && (
            <div className="mt-1 space-y-1 pl-4">
              {systemMenus.map((menu) => {
                const Icon = menu.icon;
                return (
                  <NavLink
                    key={menu.to}
                    to={menu.to}
                    end
                    onClick={handleNavigate}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-2xl px-4 py-2.5 transition ${
                        isActive
                          ? "bg-[#bda752] text-white shadow-lg"
                          : "text-white/70 hover:bg-white/10"
                      }`
                    }
                  >
                    <Icon size={17} />
                    <span className="text-sm font-medium">{menu.title}</span>
                  </NavLink>
                );
              })}
            </div>
          )}
        </div>
      </nav>
    </>
  );
}

export function AdminLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Mobile header */}
      <header className="sticky top-0 z-40 flex items-center justify-between gap-3 bg-[#32362B] px-4 py-3 text-white lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          className="flex h-10 w-10 items-center justify-center rounded-xl transition hover:bg-white/10"
        >
          <Menu size={22} />
        </button>
        <h1 className="text-lg font-black">VOKS Admin</h1>
        <div className="w-10" />
      </header>

      <div className="flex">
        {/* Desktop sidebar */}
        <aside className="hidden w-72 shrink-0 bg-[#32362B] text-white lg:block">
          <div className="sticky top-0 h-screen overflow-y-auto">
            <SidebarContent />
          </div>
        </aside>

        {/* Mobile drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => setDrawerOpen(false)}
            />
            <div className="absolute inset-y-0 left-0 w-[85vw] max-w-xs overflow-y-auto bg-[#32362B] text-white shadow-2xl">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl text-white/70 transition hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
              <SidebarContent onNavigate={() => setDrawerOpen(false)} />
            </div>
          </div>
        )}

        {/* Main */}
        <main className="admin-main w-full min-w-0 flex-1 pb-24 lg:pb-0">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="flex">
          {BOTTOM_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition ${
                    isActive ? "text-[#bda752]" : "text-gray-500"
                  }`
                }
              >
                <Icon size={20} />
                {item.title}
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-gray-500"
          >
            <Menu size={20} />
            Menu
          </button>
        </div>
      </nav>
    </div>
  );
}