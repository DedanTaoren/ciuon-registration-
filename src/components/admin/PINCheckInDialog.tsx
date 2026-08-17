import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Copy, RefreshCw } from "lucide-react";

type PINCheckInDialogProps = {
  registrationId: string;
  regCode: string;
  registrationName: string;
  onClose?: () => void;
};

export function PINCheckInDialog({
  registrationId,
  regCode,
  registrationName,
  onClose,
}: PINCheckInDialogProps) {
  const [open, setOpen] = useState(false);
  const [pin, setPIN] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPIN, setShowPIN] = useState(false);

  async function generatePIN() {
    setLoading(true);
    try {
      // Generate a random 6-digit PIN
      const newPIN = Math.floor(100000 + Math.random() * 900000).toString();
      setPIN(newPIN);
      setShowPIN(true);
      toast.success(`PIN generated: ${newPIN}`);
    } catch (error) {
      toast.error("Failed to generate PIN");
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  async function completePINCheckIn() {
    if (!pin) {
      toast.error("No PIN generated");
      return;
    }

    setLoading(true);
    try {
      const { data: session } = await supabase.auth.getUser();
      const { error } = await supabase
        .from("registrations")
        .update({
          checked_in_at: new Date().toISOString(),
          checked_in_by: session.user?.id ?? null,
          check_in_method: "pin",
          checkin_note: `PIN Check-in: ${pin}`,
        })
        .eq("id", registrationId);

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success(`✓ ${registrationName} checked in via PIN`);
      setOpen(false);
      setPIN("");
      setShowPIN(false);
      onClose?.();
    } catch (error) {
      toast.error("Failed to check in");
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  function copyPIN() {
    navigator.clipboard.writeText(pin);
    toast.success("PIN copied to clipboard");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <div>
        <Button
          variant="outline"
          onClick={() => setOpen(true)}
          size="sm"
        >
          📱 PIN Check-in
        </Button>
      </div>

      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>PIN-Based Check-in</DialogTitle>
          <DialogDescription>
            Generate a PIN for {registrationName} ({regCode}) — useful for students without phones
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!pin ? (
            <Button
              onClick={generatePIN}
              disabled={loading}
              className="w-full"
              size="lg"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              {loading ? "Generating…" : "Generate PIN"}
            </Button>
          ) : (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium">PIN Code</label>
                <div className="flex gap-2">
                  <div className="flex flex-1 items-center justify-center rounded-lg border-2 border-primary bg-primary/5 py-6 font-mono text-3xl font-bold tracking-widest">
                    {showPIN ? pin : "••••••"}
                  </div>
                  <Button
                    variant="outline"
                    onClick={copyPIN}
                    size="icon"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="rounded-md bg-blue-50 p-3 text-sm">
                <p className="font-medium text-blue-900">How to use:</p>
                <ul className="mt-2 list-inside list-disc space-y-1 text-blue-800">
                  <li>Display this PIN to the student</li>
                  <li>They verify their name and PIN at the PIN check-in station</li>
                  <li>Staff enters PIN to complete check-in</li>
                </ul>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setPIN("");
                    setShowPIN(false);
                  }}
                  className="flex-1"
                >
                  Generate New PIN
                </Button>
                <Button
                  onClick={completePINCheckIn}
                  disabled={loading}
                  className="flex-1"
                >
                  {loading ? "Checking in…" : "Complete Check-in"}
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
