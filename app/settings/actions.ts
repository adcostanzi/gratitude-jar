"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type SavePreferencesResult = {
  message: string;
  success: boolean;
};

export async function saveReminderPreferences(
  _previousState: SavePreferencesResult,
  formData: FormData,
): Promise<SavePreferencesResult> {
  const enabled = formData.get("enabled") === "on";
  const reminderTime = String(formData.get("reminderTime") ?? "");
  const timezone = String(formData.get("timezone") ?? "");

  const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(reminderTime);

  if (!validTime) {
    return { success: false, message: "Please choose a valid time." };
  }

  try {
    new Intl.DateTimeFormat("en", { timeZone: timezone });
  } catch {
    return { success: false, message: "Please choose a valid time zone." };
  }

  const supabase = await createClient();
  const { data, error: authError } = await supabase.auth.getUser();

  if (authError || !data.user) {
    return { success: false, message: "Please sign in again." };
  }

const { data: supportedTimezone, error: timezoneError } =
  await supabase.rpc("is_supported_reminder_timezone", {
    zone_name: timezone,
  });

if (timezoneError) {
  console.error("Could not validate time zone:", timezoneError);
  return {
    success: false,
    message: "Could not validate your time zone. Please try again.",
  };
}

if (!supportedTimezone) {
  return {
    success: false,
    message: "Please enter a supported time zone, such as America/Denver.",
  };
}

  const { error } = await supabase.from("reminder_preferences").upsert({
    user_id: data.user.id,
    enabled,
    reminder_time: reminderTime,
    timezone,
  });

  if (error) {
    console.error("Could not save reminder preferences:", error);
    return {
      success: false,
      message: "Could not save your preferences. Please try again.",
    };
  }

  revalidatePath("/settings");

  return { success: true, message: "Your preferences have been saved." };
}
