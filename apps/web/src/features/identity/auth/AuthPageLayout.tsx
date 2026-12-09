import type { ReactNode } from "react";
import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shared frame for the sign-in, registration and password-reset pages. */
export function AuthPageLayout({
  title,
  subtitle,
  icon,
  back = { label: "Back to Explorer", to: "/" },
  footer,
  children,
}: {
  title: string;
  subtitle: ReactNode;
  /** Shown above the title, e.g. the site logo. */
  icon?: ReactNode;
  back?: { label: string; to: string };
  footer?: ReactNode;
  children: ReactNode;
}) {
  const [, setLocation] = useLocation();
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="h-14 border-b border-border bg-card flex items-center px-6 shrink-0 z-10 shadow-sm">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation(back.to)}
          className="-ml-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> {back.label}
        </Button>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center p-6 py-12">
        <div className="w-full max-w-sm space-y-8">
          <div className="text-center space-y-2">
            {icon}
            <h1 className="font-serif text-3xl font-medium tracking-tight">{title}</h1>
            <p className="text-muted-foreground">{subtitle}</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-6 shadow-sm">{children}</div>
          {footer && <div className="text-center text-sm">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

export function OrDivider({ className = "mt-6" }: { className?: string }) {
  return (
    <div className={`${className} flex items-center justify-center`}>
      <div className="h-px bg-border flex-1"></div>
      <span className="px-4 text-xs text-muted-foreground uppercase tracking-wider">or</span>
      <div className="h-px bg-border flex-1"></div>
    </div>
  );
}

export function SiteLogo() {
  return <img src="/logo.png" alt="UW Degree Explorer Logo" className="h-16 object-contain mx-auto mb-6" />;
}
