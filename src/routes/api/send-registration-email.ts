import type { RequestHandler } from "@tanstack/start";
import { json } from "@tanstack/start";
import { generateRegistrationEmailHTML, generateRegistrationEmailText } from "@/lib/email-service";

interface EmailRequest {
  to: string;
  registration_id: string;
  event_title: string;
  attendee_name: string;
  reg_code: string;
  event_starts_at: string;
  event_ends_at?: string;
  venue?: string;
  meeting_link?: string;
  is_online: boolean;
  attendance_mode: string;
  emailType: "confirmation" | "ticket" | "reminder";
}

/**
 * Send registration confirmation email via your email service
 * This is a simple endpoint that can integrate with services like:
 * - SendGrid
 * - Mailgun
 * - AWS SES
 * - Resend.com
 * - Or any other email service
 */
export const POST: RequestHandler<EmailRequest> = async (event) => {
  try {
    const payload = await event.request.json() as EmailRequest;

    if (!payload.to || !payload.event_title || !payload.attendee_name) {
      return json({ error: "Missing required fields" }, { status: 400 });
    }

    const emailHTML = generateRegistrationEmailHTML(payload);
    const emailText = generateRegistrationEmailText(payload);
    const fromAddress = `CIUON Admin <${process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev"}>`;

    const resendApiKey = process.env.RESEND_API_KEY;

    if (resendApiKey) {
      console.log(`📧 [RESEND] Sending email to ${payload.to} from ${fromAddress}`);
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [payload.to],
          reply_to: process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev",
          subject: `${payload.emailType === "confirmation" ? "Registration Successful" : "Your Event Ticket"}: ${payload.event_title}`,
          html: emailHTML,
          text: emailText,
        }),
      });

      const responseText = await response.text();
      if (!response.ok) {
        console.error(`❌ [RESEND] Email send FAILED (${response.status}):`, responseText);
        return json({ error: responseText || "Failed to send email" }, { status: 500 });
      }

      console.log(`✅ [RESEND] Email sent successfully to:`, payload.to);
      return json({ success: true, message: "Email sent successfully", to: payload.to, type: payload.emailType });
    }

    console.log("📧 [DEV MODE] Email would be sent to:", payload.to);
    console.log("📧 From:", fromAddress);
    console.log("📧 Subject:", `Registration Successful: ${payload.event_title}`);

    return json({
      success: true,
      message: "Email queued for sending",
      to: payload.to,
      type: payload.emailType,
    });
  } catch (error) {
    console.error("❌ Email sending error:", error);
    return json(
      { error: error instanceof Error ? error.message : "Failed to send email" },
      { status: 500 }
    );
  }
};
