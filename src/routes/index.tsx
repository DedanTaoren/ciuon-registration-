import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, MapPin, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader, SiteFooter } from "@/components/app/SiteHeader";
import { ChatWidget } from "@/components/ChatWidget";
import { useLanguage } from "@/lib/language-context";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Events & Registration — Confucius Institute UoN" },
      {
        name: "description",
        content:
          "Browse upcoming Confucius Institute University of Nairobi events, register online and receive a QR digital ticket instantly.",
      },
      { property: "og:title", content: "Events & Registration — Confucius Institute UoN" },
      {
        property: "og:description",
        content: "Register for Confucius Institute UoN events and get your QR digital ticket.",
      },
    ],
  }),
  component: Index,
});

function formatDate(value: string) {
  return new Date(value).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Index() {
  const { t } = useLanguage();
  const { data: events, isLoading } = useQuery({
    queryKey: ["public-events"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("id, title, description, venue, starts_at, cover_image_url")
        .eq("is_published", true)
        .order("starts_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader showLogo />

      <section className="border-b border-border bg-gradient-to-b from-accent to-background">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Confucius Institute at the University of Nairobi
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight text-foreground sm:text-5xl">
            {t("home.title")}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground">
            {t("home.subtitle")}
          </p>
          <a
            href="#events"
            className="mt-8 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-deep"
          >
            {t("home.viewDetails")} <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>

      <main id="events" className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-2xl font-semibold">Upcoming events</h2>
        <p className="mt-1 text-sm text-muted-foreground">Select an event to view details and register.</p>

        {isLoading ? (
          <p className="mt-8 text-sm text-muted-foreground">Loading events…</p>
        ) : !events?.length ? (
          <p className="mt-8 rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            {t("home.noEvents")}
          </p>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((e) => (
              <Link
                key={e.id}
                to="/events/$eventId"
                params={{ eventId: e.id }}
                className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-lg"
              >
                {e.cover_image_url ? (
                  <img
                    src={e.cover_image_url}
                    alt={e.title}
                    loading="lazy"
                    className="h-40 w-full object-cover"
                  />
                ) : (
                  <div className="h-2 w-full bg-primary" />
                )}
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-semibold group-hover:text-primary">{e.title}</h3>
                  <p className="mt-2 line-clamp-3 flex-1 text-sm text-muted-foreground">{e.description}</p>
                  <div className="mt-4 space-y-1 text-xs text-muted-foreground">
                    <p className="flex items-center gap-2">
                      <CalendarDays className="h-3.5 w-3.5 text-primary" /> {formatDate(e.starts_at)}
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-primary" /> {e.venue || "To be announced"}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <SiteFooter />

      {/* Floating Support Widgets */}
      <ChatWidget />
      
      {/* WhatsApp Floating Button */}
      <a
        href="https://wa.me/254708688383?text=Hello%2C%20I%20need%20help%20with%20CIUON%20events%20and%20registration."
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg ring-2 ring-white/80 transition-all hover:scale-105"
        title="WhatsApp Support"
      >
        <svg viewBox="0 0 32 32" className="h-7 w-7" fill="currentColor" aria-hidden="true">
          <path d="M16.2 3.2C9.5 3.2 4 8.7 4 15.4c0 2.3.7 4.5 1.8 6.4L4 28l6.5-1.8c1.8 1 3.9 1.6 6.1 1.6 6.7 0 12.2-5.5 12.2-12.2 0-6.7-5.5-12.2-12.2-12.2zm6.9 17.4c-.3.8-1.7 1.5-2.4 1.6-.6.1-1.4.2-4.6-.9-3.9-1.4-6.4-5.1-6.6-5.3-.2-.2-1.7-2.2-1.7-4.2 0-2 .9-3 1.4-3.4.4-.4.9-.5 1.1-.5h.7c.3 0 .7 0 1 .7.4.8 1.2 2.8 1.3 2.9.1.1.1.4 0 .6-.1.2-.2.4-.4.6-.2.2-.5.5-.7.7-.2.2-.4.4-.2.8.2.4 1.1 1.9 2.4 3 1.7 1.5 3.1 1.9 3.5 2.1.4.2.6.2.9-.1.3-.3 1.1-1.3 1.4-1.8.3-.5.6-.4.9-.2.3.2 1.8 1.1 2.1 1.3.3.2.5.3.6.5.1.2.1.7-.2 1.5z" />
        </svg>
      </a>
    </div>
  );
}
