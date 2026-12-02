import { redirect } from "next/navigation";
import { Bell, Mail, UserRound } from "lucide-react";

import { createClient } from "@/lib/supabase/server";

import ReminderForm from "@/components/settings/reminder-form";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    redirect("/auth/login");
  }

  const { data: preferences, error: preferencesError } = await supabase
    .from("reminder_preferences")
    .select("enabled, reminder_time, timezone")
    .eq("user_id", data.user.id)
    .maybeSingle();
  return (
    <main className="min-h-screen bg-white px-6 pb-32 pt-10 text-jar-charcoal">
      <div className="mx-auto max-w-4xl space-y-6">
        <header>
          <h1 className="text-4xl font-semibold">Settings</h1>
          <p className="mt-2 text-jar-gray">
            Manage your account and preferences.
          </p>
        </header>

        <section className="overflow-hidden rounded-2xl border border-[#DCE9DE]">
          <div className="flex items-center gap-4 bg-jar-sage-light p-6">
            <span className="rounded-2xl bg-white/60 p-3 text-jar-sage">
              <UserRound aria-hidden="true" />
            </span>

            <div>
              <h2 className="text-xl font-semibold">Account information</h2>
              <p className="text-sm text-jar-gray">
                Your account details and login email.
              </p>
            </div>
          </div>

          <div className="p-6 sm:px-10">
            <label htmlFor="account-email" className="font-semibold">
              Email address
            </label>

            <div className="mt-2 flex items-center gap-3 rounded-xl border border-gray-300 px-4 bg-gray-50">
              <Mail size={20} className="text-jar-gray" aria-hidden="true" />
              <input
                id="account-email"
                type="email"
                value={data.user.email ?? ""}
                readOnly
                className="w-full bg-transparent py-3 outline-none"
              />
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#DCE9DE]">
          <div className="flex items-center gap-4 bg-jar-gold-light p-6">
            <span className="rounded-2xl bg-white/60 p-3">
              <Bell aria-hidden="true" />
            </span>

            <div>
              <h2 className="text-xl font-semibold">Preferences</h2>
              <p className="text-sm text-jar-gray">
                Personalize your Gratitude Jar experience.
              </p>
            </div>
          </div>

          {preferencesError ? (
            <p role="alert" className="p-6 text-red-700">
              Could not load your reminder preferences.
            </p>
          ) : (
            <ReminderForm preferences={preferences} />
          )}
        </section>
      </div>
    </main>
  );
}
