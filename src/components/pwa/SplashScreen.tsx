import { useEffect, useState } from "react";

const SPLASH_SESSION_KEY = "voks_next_splash_seen";

export function SplashScreen() {
  const [visible, setVisible] = useState(() => {
    if (typeof window === "undefined") return false;
    return !sessionStorage.getItem(SPLASH_SESSION_KEY);
  });
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!visible) return;

    sessionStorage.setItem(SPLASH_SESSION_KEY, "1");

    const fadeTimer = window.setTimeout(() => setFading(true), 750);
    const hideTimer = window.setTimeout(() => setVisible(false), 1100);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white transition-opacity duration-300 ${
        fading ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div className="flex flex-col items-center gap-5 px-8">
        <img
          src="/logo.svg"
          alt="Voks Next"
          width={180}
          height={180}
          className="h-36 w-36 object-contain"
        />
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#8f792a]">
            New Experience Transformation
          </p>
        </div>
        <div className="h-1 w-32 overflow-hidden rounded-full bg-gray-100">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-[#bda752]" />
        </div>
      </div>
    </div>
  );
}
