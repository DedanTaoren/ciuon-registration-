import { supabase } from "@/integrations/supabase/client";
import { sendRegistrationEmail } from "./email-service";

export type RegistrationInput = {
  event_id: string;
  reg_code: string;
  title?: string | null;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  institution?: string | null;
  specialization?: string | null;
  category?: string | null;
  attendance_mode?: string | null;
  package_id?: string | null;
  autoCheckIn?: boolean;
};

export async function createDirectRegistration(input: RegistrationInput) {
  const packageId = typeof input.package_id === "string" ? input.package_id.trim() : input.package_id;

  const payload = {
    event_id: input.event_id,
    reg_code: input.reg_code,
    title: (input.title ?? "").trim(),
    first_name: input.first_name.trim(),
    last_name: input.last_name.trim(),
    email: input.email.trim().toLowerCase(),
    phone: (input.phone ?? "").trim(),
    institution: (input.institution ?? "").trim(),
    specialization: (input.specialization ?? "").trim(),
    category: input.category ?? "student",
    attendance_mode: input.attendance_mode ?? "onsite",
    package_id: packageId && packageId.length > 0 ? packageId : null,
  };

  const { data, error } = await supabase.from("registrations").insert(payload).select().single();

  if (error) {
    throw new Error(error.message || "Registration failed.");
  }

  const syncToSheets = async (regCode: string) => {
    try {
      await fetch("/api/sync/sync-single", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regCode }),
      });
    } catch (syncError) {
      console.warn("Google Sheets sync warning for registration:", syncError);
    }
  };

  await syncToSheets(payload.reg_code);

  if (input.autoCheckIn) {
    const checkInPayload: Record<string, any> = {
      checked_in_at: new Date().toISOString(),
      checked_in_by: null,
      checkin_note: "QR registration",
      checked_in: true,
    };

    const { error: checkInError } = await supabase
      .from("registrations")
      .update(checkInPayload)
      .eq("id", data.id);

    if (checkInError) {
      console.warn("Could not auto-check-in QR registration:", checkInError.message);
    } else {
      await syncToSheets(payload.reg_code);
    }
  }

  // Send confirmation email asynchronously (don't wait for it)
  sendConfirmationEmail(input.event_id, data, payload).catch(err => {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error("❌ Failed to send confirmation email:", errorMsg);
  });

  return data;
}

async function sendConfirmationEmail(eventId: string, registration: any, payload: any) {
  try {
    console.log(`📧 Starting email send for registration to: ${payload.email}`);
    // Fetch event details
    const { data: event } = await supabase
      .from("events")
      .select("*")
      .eq("id", eventId)
      .single();

    if (!event) {
      console.warn("⚠️  Event not found for email:", eventId);
      return;
    }

    // Send email
    const eventData = event as any;
    console.log(`📧 Sending confirmation email for event: ${eventData.title}`);
    const result = await sendRegistrationEmail({
      to: payload.email,
      registration_id: registration.id,
      event_title: eventData.title,
      attendee_name: `${payload.first_name} ${payload.last_name}`,
      reg_code: payload.reg_code,
      event_starts_at: eventData.starts_at,
      event_ends_at: eventData.ends_at,
      venue: eventData.venue,
      meeting_link: eventData.meeting_link || undefined,
      is_online: Boolean(eventData.is_online),
      attendance_mode: payload.attendance_mode,
    }, "confirmation");
    
    if (!result.success) {
      console.error("❌ Email send failed:", result.error);
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error("❌ Error in sendConfirmationEmail:", errorMsg);
  }
}
