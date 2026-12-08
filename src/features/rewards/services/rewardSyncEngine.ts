import { supabase } from "@/lib/supabase";
import { updateRewardOperational } from "../repositories/rewardSyncRepository";

export async function syncAll(): Promise<{ catalog: number; inventory: number; failed: boolean }> {
  try {
    const { data, error } = await supabase.functions.invoke<{
      success?: boolean;
      catalog?: number;
      inventory?: number;
      failed?: boolean;
    }>("admin-sync-rewards");

    if (error || !data?.success) {
      return { catalog: 0, inventory: 0, failed: true };
    }

    return {
      catalog: data.catalog ?? 0,
      inventory: data.inventory ?? 0,
      failed: Boolean(data.failed),
    };
  } catch {
    return { catalog: 0, inventory: 0, failed: true };
  }
}

export async function toggleRewardActive(
  id: number,
  active: boolean,
): Promise<void> {
  await updateRewardOperational(id, { reward_active: active });
}

export async function updateRewardCost(
  id: number,
  cost: number,
): Promise<void> {
  await updateRewardOperational(id, { cost });
}

export async function updateRewardFeatured(
  id: number,
  featured: boolean,
): Promise<void> {
  await updateRewardOperational(id, { featured });
}

export async function updateRewardPriority(
  id: number,
  priority: number,
): Promise<void> {
  await updateRewardOperational(id, { priority });
}
