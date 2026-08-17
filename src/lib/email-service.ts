import { toast } from "sonner";

export type EmailType = "confirmation" | "ticket" | "reminder";

export interface EmailPayload {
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
}

/**
 * Send registration confirmation email with ticket and meeting link
 */
export async function sendRegistrationEmail(payload: EmailPayload, emailType: EmailType = "confirmation") {
  try {
    console.log(`📧 Attempting to send ${emailType} email to:`, payload.to);
    const response = await fetch("/api/send-registration-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        emailType,
      }),
    });

    const responseBody = await response.text();
    if (!response.ok) {
      console.error(`❌ Email send failed (${response.status}):`, responseBody);
      throw new Error(responseBody || `HTTP ${response.status}`);
    }

    console.log(`✅ Email sent successfully to:`, payload.to);
    return { success: true };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error("❌ Email sending error:", errorMsg);
    return { success: false, error: errorMsg };
  }
}

/**
 * Generate HTML email template for registration confirmation
 */
export function generateRegistrationEmailHTML(payload: EmailPayload): string {
  const isHybrid = payload.attendance_mode === "hybrid";
  const isOnlineEvent = Boolean(payload.is_online) || isHybrid || payload.attendance_mode === "online";

  const eventDate = new Date(payload.event_starts_at).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const attendanceLabel = payload.attendance_mode === "onsite"
    ? "In-Person"
    : payload.attendance_mode === "hybrid"
      ? "Hybrid"
      : "Online";

  const venueLine = payload.venue && (!payload.is_online || isHybrid) ? `
    <div class="info-row">
      <span class="label">Venue:</span>
      <span class="value">${payload.venue}</span>
    </div>
  ` : "";

  const meetingLine = isOnlineEvent && payload.meeting_link ? `
    <div class="meeting-info">
      <h3>Join the Meeting</h3>
      <p>${isHybrid ? "This is a hybrid event. Online participants can join using the link below." : "This event is online. Click the link below to join the session:"}</p>
      <a href="${payload.meeting_link}" class="button">Join Meeting</a>
      <p style="margin-top: 10px; font-size: 14px;">
        <strong>Meeting Link:</strong><br>
        <a href="${payload.meeting_link}">${payload.meeting_link}</a>
      </p>
    </div>
  ` : "";

  const physicalCheckin = payload.attendance_mode === "onsite" || isHybrid ? `
    <p style="margin-top: 10px;">
      <strong>Location:</strong> Please come to <strong>${payload.venue || "the event venue"}</strong> on the scheduled date and time.
    </p>
  ` : "";

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', sans-serif; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #8b1e3f 0%, #b01b22 100%); color: white; padding: 30px; text-align: center; border-radius: 8px; }
          .content { padding: 20px 0; }
          .section { margin: 20px 0; padding: 15px; background: #f5f5f5; border-radius: 6px; }
          .button { display: inline-block; padding: 12px 24px; background: #8b1e3f; color: white; text-decoration: none; border-radius: 4px; margin: 10px 0; }
          .info-row { display: flex; justify-content: space-between; margin: 10px 0; padding: 10px 0; border-bottom: 1px solid #ddd; }
          .label { font-weight: bold; color: #333; }
          .value { color: #666; }
          .meeting-info { background: #eaf3ff; padding: 15px; border-left: 4px solid #1e5fbf; margin: 15px 0; }
          .footer { text-align: center; font-size: 12px; color: #999; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Registration Successful</h1>
            <p>CIUON Admin</p>
          </div>

          <div class="content">
            <div class="section">
              <h2>Hello ${payload.attendee_name},</h2>
              <p>You have successfully registered for <strong>${payload.event_title}</strong>.</p>
            </div>

            <div class="section">
              <h3>Event Details</h3>
              <div class="info-row">
                <span class="label">Event:</span>
                <span class="value">${payload.event_title}</span>
              </div>
              <div class="info-row">
                <span class="label">Date & Time:</span>
                <span class="value">${eventDate}</span>
              </div>
              ${venueLine}
              <div class="info-row">
                <span class="label">Attendance Mode:</span>
                <span class="value">${attendanceLabel}</span>
              </div>
              <div class="info-row">
                <span class="label">Registration ID:</span>
                <span class="value">${payload.reg_code}</span>
              </div>
            </div>

            ${meetingLine}

            <div class="section">
              <h3>Ticket & Check-in</h3>
              <p>Save this email as your confirmation. Your registration ID is <strong>${payload.reg_code}</strong>.</p>
              ${physicalCheckin}
              <p style="margin-top: 10px;">Please keep this email or your digital ticket available for check-in at the event.</p>
            </div>

            <div class="section">
              <h3>Contact</h3>
              <p>If you need help, contact the CIUON Admin team.</p>
            </div>
          </div>

          <div class="footer">
            <p>Confucius Institute at the University of Nairobi</p>
            <p>Sent by CIUON Admin</p>
          </div>
        </div>
      </body>
    </html>
  `;
}

/**
 * Generate plain text version of registration email
 */
export function generateRegistrationEmailText(payload: EmailPayload): string {
  const isHybrid = payload.attendance_mode === "hybrid";
  const isOnlineEvent = Boolean(payload.is_online) || isHybrid || payload.attendance_mode === "online";
  const eventDate = new Date(payload.event_starts_at).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const attendanceLabel = payload.attendance_mode === "onsite"
    ? "In-Person"
    : payload.attendance_mode === "hybrid"
      ? "Hybrid"
      : "Online";

  let text = `
REGISTRATION SUCCESSFUL
Sent by CIUON Admin

Hello ${payload.attendee_name},

You have successfully registered for ${payload.event_title}.

EVENT DETAILS:
- Event: ${payload.event_title}
- Date & Time: ${eventDate}
${payload.venue && (!payload.is_online || isHybrid) ? `- Venue: ${payload.venue}` : ""}
- Attendance Mode: ${attendanceLabel}
- Registration ID: ${payload.reg_code}
`;

  if (isOnlineEvent && payload.meeting_link) {
    text += `
JOIN THE ONLINE MEETING:
${isHybrid ? "This is a hybrid event. Use the link below to join online:" : "This event is online. Use the link below to join:"}
${payload.meeting_link}

`;
  } else if (payload.attendance_mode === "onsite" && payload.venue) {
    text += `
EVENT LOCATION:
Please come to ${payload.venue} on the scheduled date and time.

`;
  }

  text += `
TICKET & CHECK-IN:
Save this email as your registration confirmation. Please keep your registration ID (${payload.reg_code}) or this email ready for check-in.

CONTACT:
If you need help, contact the CIUON Admin team.

---
Confucius Institute at the University of Nairobi
Sent by CIUON Admin
  `;

  return text;
}
