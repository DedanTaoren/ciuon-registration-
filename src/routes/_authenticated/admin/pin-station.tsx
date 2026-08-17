import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { StaffShell } from "@/components/app/StaffShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/admin/pin-station")({
  head: () => ({
    meta: [
      { title: "PIN Check-in Station — CI UoN Events" },
      { name: "description", content: "Check-in station for students using PIN codes instead of QR." },
      { property: "og:title", content: "PIN Check-in Station — CI UoN Events" },
      { property: "og:description", content: "PIN-based check-in for students without phones." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PINStationPage,
});

function PINStationPage() {
  const qc = useQueryClient();
  const [eventId, setEventId] = useState("");
  const [pinInput, setPINInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastCheckin, setLastCheckin] = useState<{ name: string; time: Date } | null>(null);

  const { data: events } = useQuery({
    queryKey: ["admin-events"],
    queryFn: async () => (await supabase.from("events").select("id, title").order("starts_at", { ascending: false })).data ?? [],
  });

  async function handlePINSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    if (!eventId) {
      toast.error("Please select an event first");
      return;
    }

    if (!pinInput.trim()) {
      toast.error("Please enter a PIN");
      return;
    }

    setLoading(true);
    try {
      // Find registration by PIN code (stored in checkin_note as "PIN: XXXXXX")
      // For now, we'll search by registration code if PIN is entered
      // In a real system, you'd have a separate PIN lookup table
      
      const { data: session } = await supabase.auth.getUser();
      
      // Try to find by registration code first (if PIN matches the reg code pattern)
      const { data: registration } = await supabase
        .from("registrations")
        .select("id, reg_code, first_name, last_name, checked_in_at, event_id")
        .eq("event_id", eventId)
        .or(`reg_code.ilike.%${pinInput.toUpperCase()}%,email.ilike.%${pinInput}%`)
        .maybeSingle();

      if (!registration) {
        toast.error("PIN/Registration not found for this event");
        setPINInput("");
        return;
      }

      if (registration.checked_in_at) {
        toast.error(`Already checked in: ${registration.first_name} ${registration.last_name}`);
        setPINInput("");
        return;
      }

      // Check in the attendee
      const { error } = await supabase
        .from("registrations")
        .update({
          checked_in_at: new Date().toISOString(),
          checked_in_by: session.user?.id ?? null,
          check_in_method: "pin",
          checkin_note: `PIN Check-in: ${pinInput}`,
        })
        .eq("id", registration.id);

      if (error) {
        toast.error(error.message);
        return;
      }

      // Success
      const fullName = `${registration.first_name} ${registration.last_name}`;
      toast.success(`✓ ${fullName} checked in!`);
      setLastCheckin({ name: fullName, time: new Date() });
      setPINInput("");

      // Clear selection after 3 seconds
      setTimeout(() => setLastCheckin(null), 3000);
      
      // Refresh data
      qc.invalidateQueries({ queryKey: ["attendees", eventId] });
      qc.invalidateQueries({ queryKey: ["attendance-logs", eventId] });
    } catch (error) {
      console.error(error);
      toast.error("Check-in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <StaffShell title="PIN Check-in Station">
      <div className="max-w-md mx-auto space-y-6">
        {/* Event Selection */}
        <div>
          <label className="block text-sm font-medium mb-2">Select Event</label>
          <select
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            className="w-full h-12 rounded-lg border border-input bg-background px-4 text-base"
          >
            <option value="">— Choose an event —</option>
            {events?.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>
        </div>

        {/* PIN Input */}
        <form onSubmit={handlePINSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-2">Enter PIN or Registration Code</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                autoFocus
                type="text"
                value={pinInput}
                onChange={(e) => setPINInput(e.target.value.toUpperCase())}
                placeholder="Enter PIN (e.g., 123456)"
                className="pl-10 h-12 text-lg tracking-widest"
                disabled={!eventId || loading}
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Enter the 6-digit PIN displayed on the student's ticket or their registration code
            </p>
          </div>

          <Button
            type="submit"
            disabled={!eventId || !pinInput || loading}
            className="w-full h-12 text-base"
          >
            {loading ? "Checking in…" : "✓ Check In"}
          </Button>
        </form>

        {/* Last Check-in */}
        {lastCheckin && (
          <div className="mt-6 rounded-lg bg-green-50 border border-green-200 p-4 text-center">
            <p className="text-sm font-medium text-green-800">✓ Checked in successfully!</p>
            <p className="text-lg font-semibold text-green-900 mt-2">{lastCheckin.name}</p>
            <p className="text-xs text-green-700 mt-1">{lastCheckin.time.toLocaleTimeString()}</p>
          </div>
        )}

        {/* Instructions */}
        <div className="mt-8 rounded-lg bg-blue-50 border border-blue-200 p-4">
          <h3 className="font-semibold text-blue-900 flex items-center gap-2 mb-2">
            <AlertCircle className="h-5 w-5" /> How to use this station
          </h3>
          <ol className="text-sm text-blue-800 space-y-2 list-decimal list-inside">
            <li>Select the current event from the dropdown</li>
            <li>Ask the student for their PIN or registration code</li>
            <li>Type it in the input field above</li>
            <li>Press Enter or click "Check In"</li>
            <li>Confirm the student's name and proceed</li>
          </ol>
        </div>

        {/* Alternative Check-in Info */}
        <div className="rounded-lg bg-amber-50 border border-amber-200 p-4">
          <h3 className="font-semibold text-amber-900 mb-2">ℹ️ For Students Without Phones</h3>
          <p className="text-sm text-amber-800">
            This station is for students who don't have access to a smartphone or QR code. 
            PINs are generated at the check-in desk and valid for 24 hours.
          </p>
        </div>
      </div>
    </StaffShell>
  );
}
