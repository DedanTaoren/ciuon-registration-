-- Add check_in_method column to registrations table
-- This tracks how attendees were checked in: qr, pin, or manual

ALTER TABLE IF EXISTS registrations
ADD COLUMN IF NOT EXISTS check_in_method VARCHAR(50) DEFAULT NULL;

-- Add comment
COMMENT ON COLUMN registrations.check_in_method IS 'Check-in method: qr (QR code), pin (PIN code), or manual (staff entry). NULL = not checked in.';

-- Create index for faster filtering
CREATE INDEX IF NOT EXISTS idx_registrations_check_in_method 
ON registrations(check_in_method);

-- Update existing checked-in records to mark as 'manual' if not already set
UPDATE registrations 
SET check_in_method = 'manual' 
WHERE checked_in_at IS NOT NULL AND check_in_method IS NULL;
