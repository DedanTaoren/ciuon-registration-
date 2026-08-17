import { useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, MapPin, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader, SiteFooter } from "@/components/app/SiteHeader";
import { EventLocationDisplay } from "@/components/EventLocationDisplay";
import { makeRegCode } from "@/lib/ticket";
import { createDirectRegistration } from "@/lib/registration";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLanguage } from "@/lib/language-context";

export const Route = createFileRoute("/events/$eventId")({
  head: () => ({
    meta: [
      { title: "Event details & registration — Confucius Institute UoN" },
      {
        name: "description",
        content: "View event date, venue, packages and register to receive your QR digital ticket.",
      },
      { property: "og:title", content: "Event details & registration — Confucius Institute UoN" },
      { property: "og:description", content: "Register and receive your QR digital ticket instantly." },
    ],
  }),
  component: EventPage,
});

type FormState = {
  title: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  institution: string;
  specialization: string;
  category: string;
  attendance_mode: string;
};

const empty: FormState = {
  title: "Mr",
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  institution: "",
  specialization: "",
  category: "student",
  attendance_mode: "onsite",
};

function EventPage() {
  const { t } = useLanguage();
  const { eventId } = Route.useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>(empty);
  const [packageId, setPackageId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["event", eventId],
    queryFn: async () => {
      const { data: event, error } = await supabase
        .from("events")
        .select("id, title, description, venue, starts_at, ends_at, cover_image_url, street_address, city, postal_code, country, latitude, longitude, google_maps_url")
        .eq("id", eventId)
        .maybeSingle();
      if (error) throw error;
      const { data: packages } = await supabase
        .from("packages")
        .select("id, name, description, price, package_perks(perks(name))")
        .eq("event_id", eventId)
        .order("sort_order");
      return { event, packages: packages ?? [] };
    },
  });

  const set = (k: keyof FormState, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.first_name || !form.last_name || !form.email) {
      toast.error("Please fill in your name and email.");
      return;
    }

    setSaving(true);
    try {
      const reg_code = makeRegCode();
      await createDirectRegistration({
        event_id: eventId,
        reg_code,
        title: form.title,
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
        phone: form.phone,
        institution: form.institution,
        specialization: form.specialization,
        category: form.category,
        attendance_mode: form.attendance_mode,
        package_id: packageId,
      });

      toast.success("Registered! Your digital ticket is ready.");
      navigate({ to: "/ticket/$code", params: { code: reg_code } });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Registration failed. Please try again.";
      console.error("Registration error:", error);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <p className="mx-auto max-w-6xl px-4 py-20 text-sm text-muted-foreground">Loading…</p>
      </div>
    );
  }

  if (!data?.event) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <div className="mx-auto max-w-6xl px-4 py-20">
          <h1 className="text-2xl font-semibold">Event not found</h1>
          <Link to="/" className="mt-4 inline-block text-sm text-primary underline">
            Back to events
          </Link>
        </div>
      </div>
    );
  }

  const ev = data.event;

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h1 className="text-3xl font-semibold">{ev.title}</h1>
            <div className="mt-4 space-y-2 text-sm text-muted-foreground">
              <p className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                {new Date(ev.starts_at).toLocaleString()}
                {ev.ends_at ? ` — ${new Date(ev.ends_at).toLocaleString()}` : ""}
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" /> {ev.venue || "To be announced"}
              </p>
            </div>
            <p className="mt-6 whitespace-pre-line leading-relaxed text-foreground">{ev.description}</p>

            {/* Location Display */}
            <div className="mt-8">
              <EventLocationDisplay
                location={{
                  street_address: ev.street_address,
                  city: ev.city,
                  postal_code: ev.postal_code,
                  country: ev.country,
                  latitude: ev.latitude,
                  longitude: ev.longitude,
                  google_maps_url: ev.google_maps_url,
                }}
              />
            </div>

            {data.packages.length > 0 && (
              <div className="mt-8">
                <h2 className="text-xl font-semibold">{t("registration.package")}</h2>
                <div className="mt-4 space-y-3">
                  {data.packages.map((p) => {
                    const perks = (p.package_perks as { perks: { name: string } | null }[])
                      .map((pp) => pp.perks?.name)
                      .filter(Boolean) as string[];
                    const selected = packageId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPackageId(p.id)}
                        className={`w-full rounded-lg border p-4 text-left transition-colors ${
                          selected ? "border-primary bg-accent" : "border-border hover:border-primary/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4">
                          <span className="font-semibold">{p.name}</span>
                          <span className="text-sm font-semibold text-primary">
                            {Number(p.price) > 0 ? `KES ${Number(p.price).toLocaleString()}` : "Free"}
                          </span>
                        </div>
                        {p.description && <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>}
                        {perks.length > 0 && (
                          <ul className="mt-2 flex flex-wrap gap-2">
                            {perks.map((perk) => (
                              <li
                                key={perk}
                                className="flex items-center gap-1 rounded-full bg-secondary px-2 py-1 text-xs text-secondary-foreground"
                              >
                                <Check className="h-3 w-3 text-primary" /> {perk}
                              </li>
                            ))}
                          </ul>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <form onSubmit={submit} className="h-fit rounded-xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-xl font-semibold">{t("event.register")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t("event.instantTicket")}</p>

            <div className="mt-5 grid gap-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label htmlFor="title">{t("event.title")}</Label>
                  <select
                    id="title"
                    value={form.title}
                    onChange={(e) => set("title", e.target.value)}
                    className="mt-1 h-10 w-full rounded-md border border-input bg-background px-2 text-sm"
                  >
                    {["Mr", "Mrs", "Ms", "Dr", "Prof"].map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="first_name">{t("event.firstName")}</Label>
                  <Input id="first_name" value={form.first_name} onChange={(e) => set("first_name", e.target.value)} required />
                </div>
                <div>
                  <Label htmlFor="last_name">{t("event.lastName")}</Label>
                  <Input id="last_name" value={form.last_name} onChange={(e) => set("last_name", e.target.value)} required />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="email">{t("event.email")}</Label>
                  <Input id="email" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required />
                </div>
                <div>
                  <Label htmlFor="phone">{t("event.phone")}</Label>
                  <Input id="phone" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
                </div>
              </div>
              <div>
                <Label htmlFor="institution">{t("event.institution")}</Label>
                <Input id="institution" value={form.institution} onChange={(e) => set("institution", e.target.value)} />
              </div>
              <div>
                <Label htmlFor="specialization">{t("event.specialization")}</Label>
                <Textarea
                  id="specialization"
                  rows={2}
                  value={form.specialization}
                  onChange={(e) => set("specialization", e.target.value)}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="category">{t("event.category")}</Label>
                  <select
                    id="category"
                    value={form.category}
                    onChange={(e) => set("category", e.target.value)}
                    className="mt-1 h-10 w-full rounded-md border border-input bg-background px-2 text-sm"
                  >
                    <option value="student">{t("event.student")}</option>
                    <option value="non_student">{t("event.nonStudent")}</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="mode">{t("event.mode")}</Label>
                  <select
                    id="mode"
                    value={form.attendance_mode}
                    onChange={(e) => set("attendance_mode", e.target.value)}
                    className="mt-1 h-10 w-full rounded-md border border-input bg-background px-2 text-sm"
                  >
                    <option value="onsite">{t("event.onsite")}</option>
                    <option value="online">{t("event.online")}</option>
                  </select>
                </div>
              </div>
            </div>

            <Button type="submit" disabled={saving} className="mt-6 w-full">
              {saving ? "Submitting…" : t("registration.submit")}
            </Button>
          </form>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
