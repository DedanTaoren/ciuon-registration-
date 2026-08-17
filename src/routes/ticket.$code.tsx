import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { getTicket } from "@/lib/tickets.functions";
import { downloadTicket, makeQrDataUrl } from "@/lib/ticket";
import { SiteHeader, SiteFooter } from "@/components/app/SiteHeader";
import { Button } from "@/components/ui/button";
import ciLogoUrl from "@/assets/ci-logo.png";
import { useLanguage } from "@/lib/language-context";

export const Route = createFileRoute("/ticket/$code")({
  head: () => ({
    meta: [
      { title: "Your digital ticket — Confucius Institute UoN" },
      { name: "description", content: "Your QR digital ticket for a Confucius Institute UoN event." },
      { property: "og:title", content: "Your digital ticket — Confucius Institute UoN" },
      { property: "og:description", content: "Show this QR code at check-in." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TicketPage,
});

function TicketPage() {
  const { t } = useLanguage();
  const { code } = Route.useParams();
  const [qr, setQr] = useState<string>("");

  const { data, isLoading } = useQuery({
    queryKey: ["ticket", code],
    queryFn: () => getTicket({ data: { code } }),
  });

  useEffect(() => {
    makeQrDataUrl(code).then(setQr);
  }, [code]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <p className="mx-auto max-w-3xl px-4 py-20 text-sm text-muted-foreground">Loading ticket…</p>
      </div>
    );
  }

  if (!data?.reg) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <div className="mx-auto max-w-3xl px-4 py-20">
          <h1 className="text-2xl font-semibold">Ticket not found</h1>
          <Link to="/" className="mt-4 inline-block text-sm text-primary underline">
            Back to events
          </Link>
        </div>
      </div>
    );
  }

  const { reg, event, packageName, perks } = data;
  const fullName = `${reg.title} ${reg.first_name} ${reg.last_name}`.trim();

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-12">
        <h1 className="text-3xl font-semibold">{t("ticket.title")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("ticket.subtitle")}
        </p>

        <div className="mt-8 overflow-hidden rounded-xl border border-border bg-card shadow-lg">
          {/* Premium header with maroon background and logo */}
          <div className="bg-primary px-6 py-6">
            <div className="flex items-center gap-4">
              <img src={ciLogoUrl} alt="Confucius Institute logo" className="h-16 w-16 rounded-lg bg-white p-2" />
              <div className="text-white">
                <p className="text-sm font-semibold tracking-wider opacity-90">CONFUCIUS INSTITUTE</p>
                <h2 className="text-2xl font-bold">University of Nairobi</h2>
              </div>
            </div>
          </div>

          {/* Ticket content */}
          <div className="grid gap-6 p-6 sm:grid-cols-[1fr_auto]">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-primary">
                {event?.title ?? "Event"}
              </p>
              <h2 className="mt-3 text-2xl font-bold">{fullName}</h2>
              <dl className="mt-6 grid gap-3 text-sm">
                <Row label={t("ticket.registrationId")} value={reg.reg_code} />
                <Row label={t("ticket.date")} value={event ? new Date(event.starts_at).toLocaleString() : "-"} />
                <Row label={t("ticket.venue")} value={event?.venue || "-"} />
                <Row label={t("ticket.package")} value={packageName || "General"} />
                <Row label={t("ticket.category")} value={reg.category === "student" ? t("event.student") : t("event.nonStudent")} />
                <Row label={t("ticket.mode")} value={reg.attendance_mode === "onsite" ? t("event.onsite") : t("event.online")} />
                {perks.length > 0 && <Row label={t("ticket.perks")} value={perks.join(", ")} />}
              </dl>
            </div>
            
            {/* QR code section with premium styling */}
            <div className="flex flex-col items-center gap-3 rounded-lg bg-gray-50 p-6">
              {qr && <img src={qr} alt="Registration QR code" width={180} height={180} className="h-48 w-48 rounded-lg border border-gray-200" />}
              <div className="text-center">
                <p className="font-mono text-sm font-bold text-primary">{reg.reg_code}</p>
                <p className="text-xs text-gray-500 mt-1">Registration Code</p>
              </div>
            </div>
          </div>

          {/* Footer info */}
          <div className="border-t border-border bg-gray-50 px-6 py-4">
            <p className="text-xs text-muted-foreground">
              {t("ticket.instructions")}
            </p>
          </div>
        </div>

        <Button
          className="mt-6"
          onClick={() =>
            downloadTicket({
              regCode: reg.reg_code,
              fullName,
              email: reg.email,
              category: reg.category === "student" ? t("event.student") : t("event.nonStudent"),
              attendanceMode: reg.attendance_mode === "onsite" ? t("event.onsite") : t("event.online"),
              packageName,
              eventTitle: event?.title ?? "Confucius Institute event",
              eventVenue: event?.venue ?? "",
              eventDate: event ? new Date(event.starts_at).toLocaleString() : "",
              perks,
            })
          }
        >
          <Download className="mr-2 h-4 w-4" /> {t("ticket.download")}
        </Button>
      </main>
      <SiteFooter />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <dt className="w-36 shrink-0 text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
