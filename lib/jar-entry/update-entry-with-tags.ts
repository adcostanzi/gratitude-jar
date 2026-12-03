"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// Keep tag updates separate from Daniel's working CRUD actions. Supabase runs
// this RPC as a single transaction so text and tag changes succeed together.
export type UpdateWithTagsResult =
  | { ok: true }
  | { ok: false; message: string; code?: string };

export async function updateGratitudeEntryWithTags(
  formData: FormData,
): Promise<UpdateWithTagsResult> {
  const supabase = await createClient();
  const { data, error: authError } = await supabase.auth.getClaims();
  if (authError || !data?.claims?.sub) {
    return { ok: false, message: "Your session has expired. Sign in again.", code: "AUTH" };
  }

  const entryId = String(formData.get("id") ?? "");
  const content = String(formData.get("content") ?? "").trim();
  const tagIds = [...new Set(formData.getAll("tags").map(String))];
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuid.test(entryId)) {
    return { ok: false, message: "Invalid memory ID.", code: "VALIDATION" };
  }
  if (!content) {
    return { ok: false, message: "Please enter a gratitude entry.", code: "VALIDATION" };
  }
  if (tagIds.some((id) => !uuid.test(id))) {
    return { ok: false, message: "One of the selected tags is invalid.", code: "VALIDATION" };
  }

  const { error } = await supabase.rpc("update_gratitude_with_tags", {
    entry_id: entryId,
    entry_content: content,
    selected_tag_ids: tagIds,
  });

  if (error) {
    // Log diagnostic fields on the server rather than exposing SQL internals
    // or user data to visitors in production.
    console.error("Failed to update gratitude and tags:", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });

    if (error.code === "PGRST202") {
      return {
        ok: false,
        code: error.code,
        message: "The Supabase edit function is not available yet (PGRST202). Check that the migration ran on this project and reload the API schema cache.",
      };
    }
    if (error.code === "42501") {
      return {
        ok: false,
        code: error.code,
        message: "Supabase denied this update (42501). Check the function's execute permission and your login session.",
      };
    }
    if (error.code === "P0001") {
      return { ok: false, code: error.code, message: error.message };
    }
    if (error.code === "23503" || error.code === "23505") {
      return {
        ok: false,
        code: error.code,
        message: "The selected tags couldn't be saved due to a database relationship error. Please contact the project team.",
      };
    }
    return {
      ok: false,
      code: error.code ?? "UNKNOWN",
      message: process.env.NODE_ENV === "development"
        ? `Supabase ${error.code ?? "error"}: ${error.message}`
        : "We couldn't update the memory and its tags. Please try again or contact the project team.",
    };
  }

  revalidatePath("/");
  revalidatePath("/memories");
  revalidatePath("/gratitude-entry");
  revalidatePath("/insights");
  return { ok: true };
}
