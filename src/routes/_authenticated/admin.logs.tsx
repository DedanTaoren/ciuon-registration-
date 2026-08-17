import { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download, Calendar, Clock, User } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { StaffShell } from "@/components/app/StaffShell";
import { AdminGuard } from "@/components/AdminGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/admin/logs")({
  head: () => ({
    meta: [
      { title: "Attendance Logs — CI UoN Events" },
      { name: "description", content: "View detailed attendance check-in logs with timestamps and staff notes." },
      { property: "og:title", content: "Attendance Logs — CI UoN Events" },
      { property: "og:description", content: "Check-in history, staff records, and notes." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LogsPage,
});

function LogsPage() {
  return (
    <AdminGuard requiredPath="/admin/logs">
      <AttendanceLogs />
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

function AttendanceLogs() {
  const [eventId, setEventId] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [checkinMethod, setCheckinMethod] = useState<"all" | "qr" | "pin" | "manual">("all");

  const { data: events } = useQuery({
    queryKey: ["admin-events"],
    queryFn: async () => (await supabase.from("events").select("id, title").order("starts_at", { ascending: false })).data ?? [],
  });

  const { data: logs } = useQuery({
    queryKey: ["attendance-logs", eventId],
    refetchInterval: 10000,
    queryFn: async () => {
      let query = supabase
        .from("registrations")
        .select(`
          id,
          reg_code,
          first_name,
          last_name,
          email,
          checked_in_at,
          checkin_note,
          checked_in_by,
          check_in_method,
          events(title),
          profiles:checked_in_by(full_name)
        `)
        .not("checked_in_at", "is", null)
        .order("checked_in_at", { ascending: false });
      
      if (eventId !== "all") query = query.eq("event_id", eventId);
      return (await query).data ?? [];
    },
  });

  const filtered = useMemo(() => {
    let result = logs ?? [];
    
    // Search filter
    if (searchQuery.trim()) {
      const needle = searchQuery.toLowerCase();
      result = result.filter((r) =>
        [r.first_name, r.last_name, r.email, r.reg_code].join(" ").toLowerCase().includes(needle)
      );
    }

    // Date filter
    if (dateFilter) {
      const filterDate = new Date(dateFilter).toDateString();
      result = result.filter((r) => {
        if (!r.checked_in_at) return false;
        return new Date(r.checked_in_at).toDateString() === filterDate;
      });
    }

    // Check-in method filter
    if (checkinMethod !== "all") {
      result = result.filter((r) => {
        const method = r.check_in_method || (r.checkin_note?.includes("QR") ? "qr" : "manual");
        return method === checkinMethod;
      });
    }

    return result;
  }, [logs, searchQuery, dateFilter, checkinMethod]);

  function exportLogs() {
    toCsv(
      filtered.map((r) => ({
        reg_code: r.reg_code,
        name: `${r.first_name} ${r.last_name}`,
        email: r.email,
        event: r.events?.title ?? "",
        checked_in_at: r.checked_in_at ? new Date(r.checked_in_at).toLocaleString() : "",
        checked_in_by: r.profiles?.full_name ?? "Unknown",
        method: r.check_in_method || "manual",
        notes: r.checkin_note ?? "",
      })),
      `attendance-logs-${new Date().toISOString().split("T")[0]}.csv`,
    );
  }

  const checkedInCount = logs?.length ?? 0;
  const qrCheckIns = filtered.filter((r) => r.check_in_method === "qr").length;
  const pinCheckIns = filtered.filter((r) => r.check_in_method === "pin").length;
  const manualCheckIns = filtered.filter((r) => r.check_in_method === "manual" || !r.check_in_method).length;

  return (
    <StaffShell title="Attendance Logs">
      <div className="space-y-4">
        {/* Filters */}
        <div className="flex flex-wrap gap-3">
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

          <select
            value={checkinMethod}
            onChange={(e) => setCheckinMethod(e.target.value as any)}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="all">All methods</option>
            <option value="qr">QR Code</option>
            <option value="pin">PIN Code</option>
            <option value="manual">Manual</option>
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          />

          <Input
            placeholder="Search name, email, ID…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="max-w-xs"
          />

          <Button variant="secondary" onClick={exportLogs}>
            <Download className="mr-2 h-4 w-4" /> Export CSV
          </Button>
        </div>

        {/* Stats */}
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-md border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">Total Check-ins</p>
            <p className="mt-1 text-2xl font-semibold">{checkedInCount}</p>
          </div>
          <div className="rounded-md border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">QR Code</p>
            <p className="mt-1 text-2xl font-semibold text-primary">{qrCheckIns}</p>
          </div>
          <div className="rounded-md border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">PIN Code</p>
            <p className="mt-1 text-2xl font-semibold text-green-600">{pinCheckIns}</p>
          </div>
          <div className="rounded-md border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">Manual</p>
            <p className="mt-1 text-2xl font-semibold">{manualCheckIns}</p>
          </div>
        </div>

        {/* Logs Table */}
        <div className="mt-6 overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-secondary/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Attendee</th>
                <th className="px-4 py-3">Reg Code</th>
                <th className="px-4 py-3">Check-in Time</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Staff</th>
                <th className="px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((log) => (
                <tr key={log.id} className="border-t border-border hover:bg-secondary/30">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium">
                        {log.first_name} {log.last_name}
                      </p>
                      <p className="text-xs text-muted-foreground">{log.email}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{log.reg_code}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 text-xs">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      {log.checked_in_at ? new Date(log.checked_in_at).toLocaleString() : "—"}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded px-2 py-1 text-xs font-medium ${
                        log.check_in_method === "qr"
                          ? "bg-blue-100 text-blue-700"
                          : log.check_in_method === "pin"
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {log.check_in_method?.toUpperCase() || "MANUAL"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {log.profiles?.full_name || "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground max-w-xs truncate">
                    {log.checkin_note || "—"}
                  </td>
                </tr>
              ))}
              {!filtered.length && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                    No attendance logs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-muted-foreground">{filtered.length} records shown</p>
      </div>
    </StaffShell>
  );
}
