/**
 * QR Code utilities for generating registration links
 */

export interface GuestQRCode {
  id: string;
  event_id: string;
  qr_code_data: string;
  created_at: string;
  created_by: string;
}

/**
 * Generate a registration URL for a guest QR code
 * The QR code links to: /qr-register/{eventId}?source=qr
 */
export function generateGuestRegistrationUrl(eventId: string, baseUrl: string = window.location.origin): string {
  return `${baseUrl}/qr-register/${eventId}?source=qr`;
}

/**
 * Generate QR code data URL using qrserver API (no dependencies)
 */
export async function generateQRCodeDataUrl(text: string, size: number = 300): Promise<string> {
  const encodedText = encodeURIComponent(text);
  const url = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodedText}`;
  return url;
}
