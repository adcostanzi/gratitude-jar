"use client";

import { useActionState, useState } from "react";
import {
  saveReminderPreferences,
  type SavePreferencesResult,
} from "@/app/settings/actions";

type Preferences = {
  enabled: boolean;
  reminder_time: string;
  timezone: string;
};

const initialResult: SavePreferencesResult = {
  success: false,
  message: "",
};
const timeZoneOptions = [
  { value: "America/Los_Angeles", label: "Pacific (Los Angeles)" },
  { value: "America/Denver", label: "Mountain (Denver)" },
  { value: "America/Winnipeg", label: "Central (Winnipeg)" },
  { value: "America/New_York", label: "Eastern (New York)" },
  { value: "America/Halifax", label: "Atlantic (Halifax)" },
  { value: "MST", label: "Mountain Standard Time" },
  { value: "UTC", label: "UTC-0" },
];
export default function ReminderForm({
  preferences,
}: {
  preferences: Preferences | null;
}) {
  const [result, formAction, pending] = useActionState(
    saveReminderPreferences,
    initialResult,
  );

  const [enabled, setEnabled] = useState(preferences?.enabled ?? false);
  const [time, setTime] = useState(
    preferences?.reminder_time?.slice(0, 5) ?? "20:00",
  );
  const [timezone, setTimezone] = useState(preferences?.timezone ?? "MST");

  return (
    <form
      action={formAction}
      className="light-form-surface space-y-5 p-6 sm:px-10"
    >
      <div className="flex items-center justify-between gap-4 border-b border-[#E6EBE6] pb-5">
        <div>
          <label htmlFor="email-reminders" className="font-semibold">
            Email reminders
          </label>
          <p className="text-sm text-jar-gray">
            Receive a gentle reminder to add a gratitude entry.
          </p>
        </div>

        <input
          id="email-reminders"
          name="enabled"
          type="checkbox"
          checked={enabled}
          onChange={(event) => setEnabled(event.target.checked)}
          className="h-5 w-5 accent-jar-sage"
        />
      </div>

      <div>
        <label htmlFor="reminder-time" className="block font-semibold">
          Reminder time
        </label>
        <p className="mb-2 text-sm text-jar-gray">
          Choose the time that works best for you.
        </p>
        <input
          id="reminder-time"
          name="reminderTime"
          type="time"
          required
          value={time}
          onChange={(event) => setTime(event.target.value)}
          className="rounded-xl border border-gray-300 bg-white p-3"
        />
      </div>

      <div>
        <label htmlFor="timezone" className="block font-semibold">
          Time zone
        </label>
        <p className="mb-2 text-sm text-jar-gray">
          Choose the time zone where you want to receive your reminder.
        </p>

        <select
          id="timezone"
          name="timezone"
          required
          value={timezone}
          onChange={(event) => setTimezone(event.target.value)}
          className="w-full rounded-xl border border-gray-300 bg-white p-3 text-jar-charcoal sm:max-w-xs"
        >
          {!timeZoneOptions.some((option) => option.value === timezone) && (
            <option value={timezone}>Current setting: {timezone}</option>
          )}

          {timeZoneOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-jar-sage px-5 py-2.5 font-semibold text-white hover:bg-jar-sage-hover disabled:opacity-50"
      >
        {pending ? "Saving..." : "Save preferences"}
      </button>

      {result.message && (
        <p
          role={result.success ? "status" : "alert"}
          className={result.success ? "text-jar-sage" : "text-red-700"}
        >
          {result.message}
        </p>
      )}
    </form>
  );
}
