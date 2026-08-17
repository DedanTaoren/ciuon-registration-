import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { StaffShell } from "@/components/app/StaffShell";
import { AdminGuard } from "@/components/AdminGuard";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({
    meta: [
      { title: "Analytics dashboard — CI UoN Events" },
      { name: "description", content: "Live registration, check-in and perk redemption analytics." },
      { property: "og:title", content: "Analytics dashboard — CI UoN Events" },
      { property: "og:description", content: "Registrations vs check-ins, categories, modes and perks." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <AdminGuard requiredPath="/admin">
      <Dashboard />
    </AdminGuard>
  );
}

function Stat({ label, value, tone = "" }: { label: string; value: string | number; tone?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-2 text-3xl font-semibold ${tone}`}>{value}</p>
    </div>
  );
}

function Dashboard() {
  const [eventId, setEventId] = useState<string>("all");

  const { data: events } = useQuery({
    queryKey: ["admin-events"],
    queryFn: async () => (await supabase.from("events").select("id, title").order("starts_at", { ascending: false })).data ?? [],
  });

  const { data } = useQuery({
    queryKey: ["analytics", eventId],
    refetchInterval: 15000,
    queryFn: async () => {
      let q = supabase.from("registrations").select("id, category, attendance_mode, checked_in_at, event_id");
      if (eventId !== "all") q = q.eq("event_id", eventId);
      const regs = (await q).data ?? [];
      const ids = regs.map((r) => r.id);
      const perks = (await supabase.from("perks").select("id, name, event_id")).data ?? [];
      const reds = ids.length
        ? (await supabase.from("redemptions").select("perk_id, registration_id").in("registration_id", ids)).data ?? []
        : [];
      return { regs, perks, reds };
    },
  });

  const regs = data?.regs ?? [];
  const checkedIn = regs.filter((r) => r.checked_in_at).length;
  const students = regs.filter((r) => r.category === "student").length;
  const onsite = regs.filter((r) => r.attendance_mode === "onsite").length;

  const perkStats = (data?.perks ?? [])
    .filter((p) => eventId === "all" || p.event_id === eventId)
    .map((p) => ({ name: p.name, redeemed: (data?.reds ?? []).filter((r) => r.perk_id === p.id).length }));

  return (
    <StaffShell title="Analytics dashboard">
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

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Registrations" value={regs.length} />
        <Stat label="Checked in" value={checkedIn} tone="text-primary" />
        <Stat
          label="Check-in rate"
          value={regs.length ? `${Math.round((checkedIn / regs.length) * 100)}%` : "0%"}
        />
        <Stat label="Perks redeemed" value={data?.reds.length ?? 0} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-base font-semibold">Category breakdown</h2>
          <div className="mt-4 space-y-3 text-sm">
            <Split label="Student" value={students} total={regs.length} />
            <Split label="Non-Student" value={regs.length - students} total={regs.length} />
          </div>
          <h2 className="mt-6 text-base font-semibold">Attendance mode</h2>
          <div className="mt-4 space-y-3 text-sm">
            <Split label="Onsite" value={onsite} total={regs.length} />
            <Split label="Online" value={regs.length - onsite} total={regs.length} />
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-base font-semibold">Perk redemptions</h2>
          {perkStats.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">No perks configured for this selection.</p>
          ) : (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={perkStats}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" fontSize={11} />
                  <YAxis allowDecimals={false} fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="redeemed" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </StaffShell>
  );
}

function Split({ label, value, total }: { label: string; value: number; total: number }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between">
        <span>{label}</span>
        <span className="font-medium">
          {value} ({pct}%)
        </span>
      </div>
      <div className="mt-1 h-2 rounded-full bg-secondary">
        <div className="h-2 rounded-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
