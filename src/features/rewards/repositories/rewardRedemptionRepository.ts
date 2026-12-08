import { supabase } from "@/lib/supabase";

export interface UserRedemption {
  id: string;
  reward_wp_id: string | null;
  reward_slug: string;
  reward_name: string;
  reward_cost: number;
  reward_status:
    | "pending"
    | "approved"
    | "completed"
    | "rejected";
  redeemed_at: string;
  approved_at: string | null;
  completed_at: string | null;
  notes: string | null;
}

export async function getUserRedemptions(
  userId: string
): Promise<UserRedemption[]> {
  const { data, error } = await supabase
    .from("reward_redeems")
    .select(
      `
      id,
      reward_id,
      reward_title,
      required_vxp,
      status,
      created_at,
      approved_at,
      completed_at,
      notes
    `
    )
    .eq("user_id", userId)
    .order("created_at", {
      ascending: false,
    });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: String(row.id),
    reward_wp_id: row.reward_id != null ? String(row.reward_id) : null,
    reward_slug: "",
    reward_name: String(row.reward_title ?? "Reward"),
    reward_cost: Number(row.required_vxp ?? 0),
    reward_status: (String(row.status ?? "pending").toLowerCase() as UserRedemption["reward_status"]),
    redeemed_at: String(row.created_at),
    approved_at: row.approved_at ? String(row.approved_at) : null,
    completed_at: row.completed_at ? String(row.completed_at) : null,
    notes: row.notes ? String(row.notes) : null,
  }));
}
