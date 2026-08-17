import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import logoUrl from "@/assets/ci-logo.png";

export type TicketData = {
  regCode: string;
  fullName: string;
  email: string;
  category: string;
  attendanceMode: string;
  packageName?: string | null;
  eventTitle: string;
  eventVenue: string;
  eventDate: string;
  perks?: string[];
};

export async function makeQrDataUrl(value: string) {
  return QRCode.toDataURL(value, { width: 640, margin: 1, color: { dark: "#B01B22", light: "#FFFFFF" } });
}

async function toDataUrl(url: string) {
  const res = await fetch(url);
  const blob = await res.blob();
  return await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.readAsDataURL(blob);
  });
}

export async function buildTicketPdf(t: TicketData) {
  const doc = new jsPDF({ unit: "pt", format: "a5", orientation: "landscape" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();

  // Subtle watermark in background
  try {
    const logo = await toDataUrl(logoUrl);
    const gs = (doc as unknown as { GState: new (o: { opacity: number }) => unknown }).GState;
    doc.saveGraphicsState();
    (doc as unknown as { setGState: (g: unknown) => void }).setGState(new gs({ opacity: 0.03 }));
    doc.addImage(logo, "PNG", W / 2 - 90, H / 2 - 90, 180, 180);
    doc.restoreGraphicsState();
  } catch {
    /* watermark is decorative */
  }

  // Premium maroon top bar
  doc.setFillColor(176, 27, 34);
  doc.rect(0, 0, W, 16, "F");

  // Centered circular logo
  try {
    const logo = await toDataUrl(logoUrl);
    const logoSize = 50;
    const logoX = W / 2 - logoSize / 2;
    const logoY = 18;
    
    // Create white circular background
    doc.setFillColor(255, 255, 255);
    doc.circle(W / 2, logoY + logoSize / 2, logoSize / 2 + 2, "F");
    doc.setDrawColor(176, 27, 34);
    doc.setLineWidth(1);
    doc.circle(W / 2, logoY + logoSize / 2, logoSize / 2 + 2);
    
    // Add logo in the center
    doc.addImage(logo, "PNG", logoX, logoY, logoSize, logoSize);
  } catch {
    /* logo is decorative */
  }

  // Institution branding
  doc.setTextColor(176, 27, 34);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("CONFUCIUS INSTITUTE", W / 2, 82, { align: "center" });
  
  doc.setTextColor(100, 100, 100);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("University of Nairobi", W / 2, 91, { align: "center" });

  // Divider line
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.5);
  doc.line(20, 96, W - 20, 96);

  // Event title
  doc.setTextColor(20, 20, 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  const titleLines = doc.splitTextToSize(t.eventTitle, W - 40);
  doc.text(titleLines, W / 2, 105, { align: "center" });

  // Attendee name - prominent
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(176, 27, 34);
  doc.text(t.fullName, W / 2, 135, { align: "center" });

  // Details section
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(70, 70, 70);
  
  let y = 155;
  const line = (label: string, value: string) => {
    doc.setTextColor(120, 120, 120);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.text(label.toUpperCase(), 30, y);
    
    doc.setTextColor(25, 25, 25);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(value || "-", 30, y + 9);
    y += 22;
  };

  line("Date", t.eventDate);
  line("Venue", t.eventVenue);
  line("Package", t.packageName || "General");
  
  // QR section on the right
  const qr = await makeQrDataUrl(t.regCode);
  
  // QR background box
  doc.setFillColor(248, 248, 248);
  doc.rect(W - 130, 140, 120, 120, "F");
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.5);
  doc.rect(W - 130, 140, 120, 120);
  
  // QR code
  doc.addImage(qr, "PNG", W - 126, 144, 112, 112);

  // Registration code below QR
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(176, 27, 34);
  doc.text(t.regCode, W - 70, 268, { align: "center" });

  // Bottom info bar
  doc.setFillColor(245, 245, 245);
  doc.rect(0, H - 22, W, 22, "F");
  
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(120, 120, 120);
  const footerText = "Present this QR code at check-in. Valid only with official CIUON registration.";
  doc.text(footerText, W / 2, H - 10, { align: "center" });

  return doc;
}

export async function downloadTicket(t: TicketData) {
  const doc = await buildTicketPdf(t);
  doc.save(`ticket-${t.regCode}.pdf`);
}

export function makeRegCode() {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  const stamp = Date.now().toString(36).slice(-4).toUpperCase();
  return `CI-${stamp}${rand}`;
}
