import { supabase } from "@/lib/supabase";

export interface BrowserTaskResult {
  success: boolean;
  output?: string;
  error?: string;
  sessionId?: string;
}

/**
 * Executes browser automation through a server-side Edge Function so API keys
 * and Node SDKs are never exposed in the client bundle.
 */
export async function executeBrowserTask(
  task: string
): Promise<BrowserTaskResult> {
  try {
    const { data, error } = await supabase.functions.invoke<BrowserTaskResult>(
      "browser-automation",
      { body: { task } }
    );

    if (error) {
      return {
        success: false,
        error: error.message || "Browser automation service unavailable",
      };
    }

    return data ?? { success: false, error: "Empty response from automation service" };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
