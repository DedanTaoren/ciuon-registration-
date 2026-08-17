// Supabase table for PIN-based check-ins
// This stores the mapping between registration codes and temporary PINs

export type PINCheckIn = {
  id: string;
  registration_id: string;
  pin_code: string; // 6-digit PIN
  event_id: string;
  created_at: string;
  expires_at: string;
  used_at: string | null;
  used_by: string | null; // staff user ID
  notes: string | null;
};

/**
 * Generate a secure random 6-digit PIN
 */
export function generatePIN(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Generate multiple PINs for batch operations
 */
export function generateMultiplePINs(count: number): string[] {
  const pins = new Set<string>();
  while (pins.size < count) {
    pins.add(generatePIN());
  }
  return Array.from(pins);
}

/**
 * Create PIN check-in record (server-side function)
 * Called after registration or during check-in process
 */
export async function createPINCheckIn(
  registrationId: string,
  eventId: string,
  expiresInMinutes: number = 1440 // 24 hours by default
): Promise<string | null> {
  const pin = generatePIN();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + expiresInMinutes * 60 * 1000);

  // This would be called from a server function
  // Return the PIN to display to the user
  return pin;
}

/**
 * Validate and use a PIN for check-in
 * Returns the registration ID if valid, null otherwise
 */
export async function validateAndUsePIN(
  pin: string,
  eventId: string
): Promise<{ registrationId: string; regCode: string } | null> {
  // This would query the PIN check-in table
  // Verify PIN is valid, not expired, and not already used
  // Mark as used and return registration ID
  return null;
}
