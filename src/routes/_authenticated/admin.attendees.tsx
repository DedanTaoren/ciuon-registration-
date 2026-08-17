import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Link2, RotateCcw, Calendar } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { StaffShell } from "@/components/app/StaffShell";
import { AdminGuard } from "@/components/AdminGuard";
import { CheckinPanel } from "@/components/app/CheckinPanel";
import { ManualRegistrationDialog } from "@/components/admin/ManualRegistrationDialog";
import { PINCheckInDialog } from "@/components/admin/PINCheckInDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/admin/attendees")({
  head: () => ({
    meta: [
      { title: "Attendees — CI UoN Events" },
      { name: "description", content: "Search registered attendees, mark attendance and export lists." },
      { property: "og:title", content: "Attendees — CI UoN Events" },
      { property: "og:description", content: "Attendee registry, check-in logs and CSV exports." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AttendeesPage,
});

function AttendeesPage() {
  return (
    <AdminGuard requiredPath="/admin/attendees">
      <Attendees />
    </AdminGuard>
  );
}

function toCsv(rows: Record<string, unknown>[], filename: string) {
  if (!rows.length) { toast.error("Nothing to export"); return; }
  const headers = Object.keys(rows[0] ?? {});
  const csv = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(",")),
  ].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function Attendees() {
  const qc = useQueryClient();
  const [eventId, setEventId] = useState("all");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const { data: events } = useQuery({
    queryKey: ["admin-events"],
    queryFn: async () => (await supabase.from("events").select("id, title").order("starts_at", { ascending: false })).data ?? [],
  });

  const { data: rows } = useQuery({
    queryKey: ["attendees", eventId],
    refetchInterval: 20000,
    queryFn: async () => {
      let query = supabase
        .from("registrations")
        .select("*, events(title), packages(name)")
        .order("created_at", { ascending: false });
      if (eventId !== "all") query = query.eq("event_id", eventId);
      return (await query).data ?? [];
    },
  });

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return rows ?? [];
    return (rows ?? []).filter((r) =>
      [r.first_name, r.last_name, r.email, r.reg_code, r.institution].join(" ").toLowerCase().includes(needle),
    );
  }, [rows, q]);

  async function resetPerks(id: string) {
    if (!confirm("Reset all perk redemptions for this attendee?")) return;
    const { error } = await supabase.from("redemptions").delete().eq("registration_id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Redemptions reset");
    qc.invalidateQueries({ queryKey: ["reg-detail", id] });
  }

  function copyTicket(code: string) {
    navigator.clipboard.writeText(`${window.location.origin}/ticket/${code}`);
    toast.success("Ticket link copied — send it to the attendee");
  }

  function exportAttendees() {
    toCsv(
      filtered.map((r) => ({
        reg_code: r.reg_code,
        title: r.title,
        first_name: r.first_name,
        last_name: r.last_name,
        email: r.email,
        phone: r.phone,
        institution: r.institution,
        specialization: r.specialization,
        category: r.category,
        attendance_mode: r.attendance_mode,
        event: r.events?.title ?? "",
        package: r.packages?.name ?? "",
        registered_at: r.created_at,
      })),
      "attendees.csv",
    );
  }

  function exportCheckins() {
    toCsv(
      filtered
        .filter((r) => r.checked_in_at)
        .map((r) => ({
          reg_code: r.reg_code,
          name: `${r.first_name} ${r.last_name}`,
          event: r.events?.title ?? "",
          checked_in_at: r.checked_in_at,
          note: r.checkin_note ?? "",
        })),
      "checkin-log.csv",
    );
  }

  return (
    <StaffShell title="Attendees">
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="all">All events</option>
          {events?.map((e) => (
            <option key={e.id} value={e.id}>
              {e.title}
            </option>
          ))}
        </select>
        <Input className="max-w-xs" placeholder="Search name, email, ID…" value={q} onChange={(e) => setQ(e.target.value)} />
        
        {eventId !== "all" && (
          <ManualRegistrationDialog 
            eventId={eventId}
            onSuccess={() => qc.invalidateQueries({ queryKey: ["attendees", eventId] })}
          />
        )}
        
        <Link to="/admin/logs">
          <Button variant="secondary">
            <Calendar className="mr-2 h-4 w-4" /> Logs
          </Button>
        </Link>
        
        <Button variant="secondary" onClick={exportAttendees}>
          <Download className="mr-2 h-4 w-4" /> Attendees CSV
        </Button>
        <Button variant="secondary" onClick={exportCheckins}>
          <Download className="mr-2 h-4 w-4" /> Check-in log CSV
        </Button>
        <span className="text-sm text-muted-foreground">{filtered.length} shown</span>
      </div>

      {openId && (
        <div className="mt-6">
          <CheckinPanel registrationId={openId} onClose={() => setOpenId(null)} />
        </div>
      )}

      <div className="mt-6 overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-secondary/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Reg ID</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Event</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="px-4 py-3 font-mono text-xs">{r.reg_code}</td>
                <td className="px-4 py-3">
                  {r.first_name} {r.last_name}
                  <div className="text-xs text-muted-foreground">{r.email}</div>
                </td>
                <td className="px-4 py-3">{r.events?.title}</td>
                <td className="px-4 py-3 capitalize">{r.category}</td>
                <td className="px-4 py-3 capitalize">{r.attendance_mode}</td>
                <td className="px-4 py-3">
                  {r.checked_in_at ? (
                    <span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
                      Checked in
                    </span>
                  ) : (
                    <span className="rounded-full bg-secondary px-2 py-1 text-xs">Registered</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => setOpenId(r.id)} className="rounded-md border border-border px-2 py-1 text-xs hover:bg-secondary">
                      Manage
                    </button>
                    <PINCheckInDialog
                      registrationId={r.id}
                      regCode={r.reg_code}
                      registrationName={`${r.first_name} ${r.last_name}`}
                      onClose={() => qc.invalidateQueries({ queryKey: ["reg-detail", r.id] })}
                    />
                    <button onClick={() => copyTicket(r.reg_code)} title="Copy ticket link" className="rounded-md border border-border px-2 py-1 hover:bg-secondary">
                      <Link2 className="h-4 w-4" />
                    </button>
                    <button onClick={() => resetPerks(r.id)} title="Reset perks" className="rounded-md border border-border px-2 py-1 hover:bg-secondary">
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!filtered.length && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  No attendees yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </StaffShell>
  );
}
