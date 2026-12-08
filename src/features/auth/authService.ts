import type { User } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";
import { queryClient } from "@/lib/query-client";
import { isPilotAtCap } from "./pilotConfig";
import { track } from "@/core/action-engine";
import { getReferralCode, clearReferralCode } from "@/lib/referralStorage";
import { findProfile, updateProfileRow } from "@/features/profile/services/profileRepository";
import { calculateProfileCompletion } from "@/features/profile/utils/profileCompletion";

export async function syncAuthProfile(authUser: User) {
  try {
    const avatarUrl =
      (authUser.user_metadata?.avatar_url as string) ??
      (authUser.user_metadata?.picture as string) ??
      null;

    const updates: Record<string, string | null> = {
      email: authUser.email ?? "",
    };

    if (avatarUrl) {
      updates.avatar_url = avatarUrl;
    }

    await updateProfileRow(authUser.id, updates);
  } catch (err) {
    console.error("[AUTH] profile sync failed:", err);
  }
}

export async function handlePostLogin(user: User) {
  sessionStorage.removeItem("redirectAfterLogin");
  track("USER_LOGIN", user.id, {
    at: new Date().toISOString(),
  });
  await processReferralAfterLogin(user.id);
  await syncAuthProfile(user);
  await checkAndFireProfileCompletion(user.id);
}

export async function checkAndFireProfileCompletion(userId: string) {
  try {
    const profile = await findProfile(userId);
    if (!profile) return;

    const completion = calculateProfileCompletion(profile);
    if (completion >= 100 && !profile.profile_reward_claimed) {
      await supabase.rpc("set_profile_completion", { p_user_id: userId });
      track("PROFILE_COMPLETED", userId, { completed_at: new Date().toISOString() });
    }
  } catch (err) {
    console.error("[AUTH] profile completion check failed:", err);
  }
}

export async function processReferralAfterLogin(userId: string) {
  const refCode = getReferralCode();
  if (!refCode) return;

  clearReferralCode();

  try {
    const { data, error } = await supabase.rpc("apply_referral_code", {
      p_code: refCode,
    });

    if (error) {
      console.error("[REFERRAL] apply_referral_code failed:", error.message);
      return;
    }

    const res = data as { success?: boolean; referrer_id?: string } | null;
    if (res?.success && res.referrer_id) {
      track("REFERRAL_SUCCESS", res.referrer_id, {
        referrer_id: res.referrer_id,
        referred_id: userId,
        timestamp: new Date().toISOString(),
      });
    }
  } catch (err) {
    console.error("[REFERRAL] processing failed:", err);
  }
}

export async function loginGoogle() {

  if (await isPilotAtCap()) {
    console.warn("[PILOT] login blocked — pilot at capacity");
    throw new Error("Pilot registration is full. Please try again later.");
  }


  /*
   * halaman yang diminta sebelum login
   */

  const ALLOWED_REDIRECT_PATHS = ["/", "/profile", "/missions", "/rewards", "/leaderboard", "/more", "/programs", "/live", "/campaigns", "/notifications"];

  const rawPath = sessionStorage.getItem("redirectAfterLogin") ?? "/";
  const redirectPath = ALLOWED_REDIRECT_PATHS.includes(rawPath) ? rawPath : "/";

  /*
   * redirect OAuth
   */

  await supabase.auth.signInWithOAuth({

    provider: "google",

    options: {

      redirectTo:
        `${window.location.origin}${redirectPath}`,

    },

  });

}

export async function logout() {

  sessionStorage.removeItem(
    "redirectAfterLogin"
  );

  queryClient.clear();
  if (typeof window !== "undefined" && "caches" in window) {
    void caches.delete("supabase-rest-cache");
    void caches.delete("navigation-cache");
  }

  await supabase.auth.signOut();

}