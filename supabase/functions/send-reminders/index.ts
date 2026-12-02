import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { Resend } from "resend";

export default {
  fetch: withSupabase({ auth: "secret" }, async (request, ctx) => {
    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const sender = Deno.env.get("REMINDER_FROM");
    const appUrl = Deno.env.get("REMINDER_APP_URL");
    const templateId = Deno.env.get("REMINDER_TEMPLATE_ID");

    if (!resendApiKey || !sender || !appUrl || !templateId ) {
      console.error("Reminder worker configuration is incomplete.");

      return Response.json(
        { error: "Reminder worker configuration is incomplete." },
        { status: 500 },
      );
    }

    const resend = new Resend(resendApiKey);
    const { data: deliveries, error: claimError } =
    await ctx.supabaseAdmin.rpc("claim_reminder_deliveries", {
      batch_size: 10,
    });

    if (claimError) {
      console.error("Could not claim reminder deliveries:", claimError);

      return Response.json(
        { error: "Could not claim reminder deliveries." },
        { status: 500 },
      );
    }

    let accepted = 0;
    let errors = 0;

    for (const delivery of deliveries ?? []) {
      let outcome: "sent" | "pending" | "failed" = "pending";
      let emailId: string | null = null;
      let failureMessage: string | null = null;

      try {
        const { data, error } = await resend.emails.send(
          {
            from: sender,
            to: delivery.recipient,
            template: {
              id: templateId,
              variables: {
                APP_URL: appUrl.replace(/\/+$/, ""),
              },
            },
          },
          {
            idempotencyKey: `reminder/${delivery.delivery_id}`,
          },
        );

        if (error) {
          failureMessage = error.message;

          const temporary =
            !error.statusCode ||
            error.statusCode === 429 ||
            error.statusCode >= 500 ||
            error.name === "concurrent_idempotent_requests";

          outcome = temporary ? "pending" : "failed";
          errors += 1;
        } else if (data?.id) {
          outcome = "sent";
          emailId = data.id;
          accepted += 1;
        } else {
          failureMessage = "Resend returned no email ID.";
          errors += 1;
        }
      } catch (error) {
        failureMessage =
          error instanceof Error ? error.message : "Email request failed.";
        errors += 1;
      }

      const { data: recorded, error: finishError } =
        await ctx.supabaseAdmin.rpc("finish_reminder_delivery", {
          delivery_id: delivery.delivery_id,
          claim_token: delivery.claim_token,
          outcome,
          email_id: emailId,
          failure_message: failureMessage,
        });

      if (finishError || !recorded) {
        console.error("Could not record a reminder result:", finishError);
        errors += 1;
      }

      await new Promise((resolve) => setTimeout(resolve, 600));
    }

    return Response.json({
      claimed: deliveries?.length ?? 0,
      accepted,
      errors,
    });
  }),
};