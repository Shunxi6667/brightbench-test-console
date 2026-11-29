import { Cpu, Radio, Zap } from "lucide-react";
import type { DeviceKind, Verdict } from "@/lib/api";
import { cn } from "@/lib/utils";

export function DeviceIcon({ kind, className }: { kind: DeviceKind; className?: string }) {
  const Icon = kind === "rf" ? Radio : kind === "power" ? Zap : Cpu;
  return <Icon className={className} strokeWidth={1.75} />;
}

export function VerdictChip({ verdict, className }: { verdict: Verdict | null; className?: string }) {
  if (!verdict) return <span className={cn("text-muted-foreground", className)}>—</span>;
  const pass = verdict === "PASS";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold tracking-wide",
        pass ? "bg-success-soft text-success" : "bg-danger-soft text-destructive",
        className,
      )}
    >
      {verdict}
    </span>
  );
}

export function Dot({ tone }: { tone: "ok" | "off" | "warn" }) {
  return (
    <span
      className={cn(
        "inline-block size-2.5 shrink-0 rounded-full",
        tone === "ok" && "bg-success shadow-[0_0_0_4px_var(--success-soft)]",
        tone === "off" && "bg-muted-foreground/50",
        tone === "warn" && "bg-warning",
      )}
    />
  );
}

export const bigButton =
  "inline-flex h-16 min-w-44 items-center justify-center gap-3 rounded-2xl px-8 text-lg font-semibold transition-all duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-hidden focus-visible:ring-4 focus-visible:ring-ring/40";
export const btnPrimary = cn(bigButton, "bg-primary text-primary-foreground shadow-card hover:brightness-110");
export const btnSecondary = cn(bigButton, "bg-card text-foreground shadow-card hover:bg-secondary");
export const btnDanger = cn(bigButton, "bg-destructive text-destructive-foreground shadow-card hover:brightness-110");
