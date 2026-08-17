import type { RequestHandler } from "@tanstack/start";
import { json } from "@tanstack/start";

interface ContactEmailRequest {
  name: string;
  email: string;
  subject?: string;
  message: string;
}

export const POST: RequestHandler<ContactEmailRequest> = async (event) => {
  try {
    const payload = await event.request.json() as ContactEmailRequest;

    if (!payload.name || !payload.email || !payload.message) {
      return json({ error: "Missing required fields" }, { status: 400 });
    }

    const subject = payload.subject || "CIUON inquiry";
    const fromAddress = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";
    const resendApiKey = process.env.RESEND_API_KEY;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #8b1e3f;">New inquiry from CIUON website</h2>
        <p><strong>Name:</strong> ${payload.name}</p>
        <p><strong>Email:</strong> ${payload.email}</p>
        <p><strong>Subject:</strong> ${subject}</p>
        <p><strong>Message:</strong></p>
        <div style="background: #f6f6f6; padding: 16px; border-radius: 8px; white-space: pre-wrap;">${payload.message.replace(/\n/g, "<br />")}</div>
      </div>
    `;

    const text = `New inquiry from CIUON website\n\nName: ${payload.name}\nEmail: ${payload.email}\nSubject: ${subject}\n\nMessage:\n${payload.message}`;

    if (resendApiKey) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: `CIUON Admin <${fromAddress}>`,
          to: ["peter.taoren@gmail.com"],
          reply_to: payload.email,
          subject: `CIUON Inquiry: ${subject}`,
          html,
          text,
        }),
      });

      const responseText = await response.text();
      if (!response.ok) {
        console.error("Resend inquiry email failed:", response.status, responseText);
        return json({ error: responseText || "Failed to send inquiry email" }, { status: 500 });
      }

      console.log("📧 Inquiry email sent via Resend from:", fromAddress);
      return json({ success: true, message: "Inquiry sent successfully" });
    }

    console.log("📧 [DEV MODE] Inquiry email would be sent to peter.taoren@gmail.com");
    return json({ success: true, message: "Inquiry queued for sending" });
  } catch (error) {
    console.error("Inquiry email sending error:", error);
    return json(
      { error: error instanceof Error ? error.message : "Failed to send inquiry email" },
      { status: 500 }
    );
  }
};
