import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Circle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export function CheckinPanel({ registrationId, onClose }: { registrationId: string; onClose?: () => void }) {
  const qc = useQueryClient();
  const key = ["reg-detail", registrationId];

  const { data } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data: reg } = await supabase
        .from("registrations")
        .select("*, events(title), packages(name, package_perks(perk_id))")
        .eq("id", registrationId)
        .maybeSingle();
      const perks = reg ? (await supabase.from("perks").select("id, name").eq("event_id", reg.event_id).order("sort_order")).data ?? [] : [];
      const reds = (await supabase.from("redemptions").select("perk_id").eq("registration_id", registrationId)).data ?? [];
      return { reg, perks, reds };
    },
  });

  const reg = data?.reg;
  if (!reg) return <p className="text-sm text-muted-foreground">Loading registration…</p>;

  const allowed: string[] | null = reg.packages
    ? (reg.packages.package_perks ?? []).map((p: { perk_id: string }) => p.perk_id)
    : null;
  const perks = (data?.perks ?? []).filter((p) => !allowed || allowed.includes(p.id));

  async function checkIn(note?: string) {
    const { data: session } = await supabase.auth.getUser();
    const { error } = await supabase
      .from("registrations")
      .update({
        checked_in_at: new Date().toISOString(),
        checked_in_by: session.user?.id ?? null,
        checkin_note: note ?? null,
      })
      .eq("id", registrationId);
    if (error) { toast.error(error.message); return; }
    
    // Sync to Google Sheets after successful check-in
    try {
      await fetch('/api/sync/sync-single', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ regCode: reg.reg_code }),
      });
    } catch (syncError) {
      console.error('Failed to sync to Google Sheets:', syncError);
      // Don't show error to user - check-in was successful
    }
    
    toast.success("Checked in");
    qc.invalidateQueries({ queryKey: key });
  }

  async function redeem(perkId: string) {
    const { data: session } = await supabase.auth.getUser();
    const { error } = await supabase
      .from("redemptions")
      .insert({ registration_id: registrationId, perk_id: perkId, redeemed_by: session.user?.id ?? null });
    if (error) { toast.error("Already redeemed or not permitted"); return; }
    toast.success("Perk redeemed");
    qc.invalidateQueries({ queryKey: key });
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-lg font-semibold">
            {reg.title} {reg.first_name} {reg.last_name}
          </p>
          <p className="text-sm text-muted-foreground">
            {reg.reg_code} · {reg.email}
          </p>
          <p className="text-sm text-muted-foreground">
            {reg.events?.title} · {reg.packages?.name ?? "No package"} · {reg.category} · {reg.attendance_mode}
          </p>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-sm text-muted-foreground underline">
            Close
          </button>
        )}
      </div>

      <div className="mt-4">
        {reg.checked_in_at ? (
          <p className="flex items-center gap-2 rounded-md bg-secondary px-3 py-2 text-sm">
            <CheckCircle2 className="h-4 w-4 text-primary" /> Checked in{" "}
            {new Date(reg.checked_in_at).toLocaleString()}
            {reg.checkin_note ? ` — ${reg.checkin_note}` : ""}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => checkIn()}>Mark checked in</Button>
            <Button
              variant="secondary"
              onClick={() => {
                const note = prompt("Reason / note for manual check-in");
                if (note !== null) checkIn(note);
              }}
            >
              Manual check-in with note
            </Button>
          </div>
        )}
      </div>

      <h3 className="mt-6 text-sm font-semibold">Perks</h3>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {perks.map((p) => {
          const done = (data?.reds ?? []).some((r) => r.perk_id === p.id);
          return (
            <button
              key={p.id}
              disabled={done}
              onClick={() => redeem(p.id)}
              className={`flex items-center justify-between rounded-md border px-3 py-3 text-sm ${
                done ? "border-border bg-secondary text-muted-foreground" : "border-primary text-primary"
              }`}
            >
              {p.name}
              {done ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
            </button>
          );
        })}
        {!perks.length && <p className="text-sm text-muted-foreground">No perks for this package.</p>}
      </div>
    </div>
  );
}
