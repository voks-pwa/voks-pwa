import {
  Home,
  Radio,
  Target,
  Gift,
  LayoutGrid,
} from "lucide-react";

import { NavLink } from "react-router-dom";

const NAV_ITEMS = [
  {
    label: "Home",
    icon: Home,
    path: "/",
  },
  {
    label: "Live",
    icon: Radio,
    path: "/live",
  },
  {
    label: "Misi",
    icon: Target,
    path: "/missions",
  },
  {
    label: "Hadiah",
    icon: Gift,
    path: "/reward-store",
  },
  {
    label: "Menu",
    icon: LayoutGrid,
    path: "/more",
  },
];

export function BottomNavigation() {
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-gray-100 bg-white/95 backdrop-blur-md shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex max-w-lg items-center justify-around px-2 py-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `relative flex min-w-[56px] flex-col items-center gap-1 rounded-2xl px-3 py-1.5 text-[11px] font-semibold transition-all duration-200 ${
                  isActive
                    ? "bg-[#bda752]/12 text-[#8f792a]"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute -top-2 h-0.5 w-6 rounded-full bg-[#bda752]" />
                  )}
                  <Icon size={20} strokeWidth={isActive ? 2.4 : 1.9} aria-hidden="true" />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
