import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader, SiteFooter } from "@/components/app/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLanguage } from "@/lib/language-context";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact us — Confucius Institute UoN" },
      {
        name: "description",
        content: "Send an inquiry to the Confucius Institute at the University of Nairobi events team.",
      },
      { property: "og:title", content: "Contact us — Confucius Institute at the University of Nairobi" },
      { property: "og:description", content: "Questions about an event? Visit or contact the Confucius Institute at the University of Nairobi." },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const { t } = useLanguage();
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    try {
      const { error } = await supabase.from("contact_messages").insert(form);

      if (error) {
        toast.error("Could not save your message. Please try again.");
        return;
      }

      const emailResponse = await fetch("/api/send-contact-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!emailResponse.ok) {
        console.error("Inquiry email failed:", await emailResponse.text());
      }

      toast.success("Message sent. We'll be in touch.");
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      console.error(err);
      toast.error("Could not send your message. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-12">
        <h1 className="text-3xl font-semibold">{t("contact.title")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("contact.subtitle")}
        </p>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-xl font-semibold">{t("contact.locationDetails")}</h2>
            <div className="mt-4 space-y-3 text-sm text-muted-foreground">
              <p>
                <span className="font-medium text-foreground">{t("contact.location")}:</span> Confucius Institute at the University of Nairobi
                <br />
                Arboretum Drive, off State House Road, Nairobi, Kenya
              </p>
              <p>
                <span className="font-medium text-foreground">{t("contact.postalAddress")}:</span> P.O. Box 30197, GPO, Nairobi, Kenya
              </p>
              <p>
                <span className="font-medium text-foreground">{t("contact.campusRef")}:</span> Located on Arboretum Drive, just off State House Road.
              </p>
            </div>

            <div className="mt-6 overflow-hidden rounded-lg border border-border">
              <iframe
                title="Confucius Institute at the University of Nairobi location map"
                src="https://www.google.com/maps?q=Confucius%20Institute%20at%20the%20University%20of%20Nairobi%2C%20Arboretum%20Drive%2C%20Nairobi%2C%20Kenya&z=15&output=embed"
                className="h-[320px] w-full border-0"
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <a
                href="https://www.google.com/maps/dir/?api=1&destination=Confucius+Institute+at+the+University+of+Nairobi+Arboretum+Drive+Nairobi+Kenya"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-deep"
              >
                {t("contact.getDirections")}
              </a>
              <a
                href="https://www.google.com/maps/search/?api=1&query=Confucius+Institute+at+the+University+of+Nairobi+Arboretum+Drive+Nairobi+Kenya"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-accent"
              >
                {t("contact.openMaps")}
              </a>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="text-xl font-semibold">{t("contact.schoolContacts")}</h2>
              <div className="mt-4 space-y-3 text-sm text-muted-foreground">
                <p>
                  <span className="font-medium text-foreground">{t("contact.university")}:</span>
                  <br />
                  +254 20 318262
                </p>
                <p>
                  <span className="font-medium text-foreground">{t("contact.ciuonOffice")}:</span>
                  <br />
                  +254 708 688 383
                </p>
                <p>
                  <span className="font-medium text-foreground">{t("contact.whatsappSupport")}:</span>
                  <br />
                  +254 708 688 383
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="text-xl font-semibold">{t("contact.visitUs")}</h2>
              <p className="mt-3 text-sm text-muted-foreground">
                {t("contact.visitUsDesc")}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={submit} className="mt-8 grid gap-4 rounded-xl border border-border bg-card p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="name">{t("contact.name")}</Label>
              <Input id="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="email">{t("contact.email")}</Label>
              <Input
                id="email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="subject">{t("contact.subject")}</Label>
            <Input id="subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="message">{t("contact.message")}</Label>
            <Textarea
              id="message"
              rows={5}
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? "Sending…" : t("contact.send")}
          </Button>
        </form>
      </main>
      <SiteFooter />
    </div>
  );
}
