import { Link } from "@tanstack/react-router";
import logo from "@/assets/ci-logo.png";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export function SiteHeader({ showLogo = false }: { showLogo?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" className="flex items-center gap-3">
          {showLogo ? (
            <img src={logo} alt="Confucius Institute logo" width={160} height={52} className="h-11 w-auto" />
          ) : (
            <span className="font-serif text-lg font-semibold text-primary">Confucius Institute</span>
          )}
          <span className="hidden border-l border-border pl-3 text-xs leading-tight text-muted-foreground sm:block">
            Confucius Institute
            <br />
            at the University of Nairobi
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-sm font-medium">
          <Link to="/" className="rounded-md px-3 py-2 hover:bg-accent">
            Events
          </Link>
          <Link to="/contact" className="rounded-md px-3 py-2 hover:bg-accent">
            Contact
          </Link>
          <Link
            to="/auth"
            className="rounded-md bg-primary px-3 py-2 text-primary-foreground transition-colors hover:bg-primary-deep"
          >
            Staff login
          </Link>
          <div className="ml-2 border-l border-border pl-2">
            <LanguageSwitcher />
          </div>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border bg-secondary">
      <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted-foreground">
        <p className="font-serif text-base text-foreground">Confucius Institute, University of Nairobi</p>
        <p className="mt-1">Bridging cultures through language, learning and exchange.</p>
        <p className="mt-4 text-xs">© {new Date().getFullYear()} Confucius Institute at the University of Nairobi.</p>
      </div>
    </footer>
  );
}
