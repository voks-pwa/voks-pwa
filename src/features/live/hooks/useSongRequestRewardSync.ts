import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { queryClient } from "@/lib/query-client";
import { profileKeys } from "@/features/profile/queries/profileQueries";

const SYNC_INTERVAL_MS = 60_000;

/**
 * Polls RadioDJ via the song-request Edge Function while a logged-in user has
 * a request waiting to be played. When the station plays it, the RPC awards the
 * "Request Lagu Diputar" mission (+25 VXP) once, then caches are refreshed.
 */
export function useSongRequestRewardSync(userId: string | null) {
  useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    let timer: number | null = null;

    async function tick() {
      try {
        const { data: pending, error } = await supabase
          .from("song_requests")
          .select("id")
          .eq("user_id", userId!)
          .is("played_at", null)
          .not("radiodj_request_id", "is", null)
          .neq("status", "rejected")
          .limit(1);

        if (cancelled || error || !pending?.length) return;

        const { data, error: invokeError } = await supabase.functions.invoke<{
          success?: boolean;
          reward?: number;
          updated?: Array<{ id: string; reward: number }>;
        }>("song-request", { body: { action: "sync" } });

        if (cancelled || invokeError || !data?.success) return;

        if ((data.reward ?? 0) > 0 || (data.updated?.length ?? 0) > 0) {
          void queryClient.invalidateQueries({ queryKey: profileKeys.detail(userId!) });
          void queryClient.invalidateQueries({ queryKey: ["missions-progress", userId] });
          void queryClient.invalidateQueries({ queryKey: ["mission-completions", userId] });
        }
      } catch {
        // Network hiccup: next tick retries.
      }
    }

    // Poll only while the tab is visible; a hidden tab resumes on visibility.
    function start() {
      if (timer !== null || cancelled) return;
      void tick();
      timer = window.setInterval(() => {
        if (document.visibilityState === "visible") void tick();
      }, SYNC_INTERVAL_MS);
    }

    function stop() {
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    }

    function onVisibility() {
      if (document.visibilityState === "visible") start();
      else stop();
    }

    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [userId]);
}
