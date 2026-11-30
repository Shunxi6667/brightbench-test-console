import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Database, History, LayoutGrid, Moon, Sun, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { getSystemStatus, OPERATOR } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Dot } from "./bits";

function Clock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="station-clock text-right leading-tight tabular-nums">
      <div className="text-xl font-semibold">
        {now ? now.toLocaleTimeString("zh-TW", { hour12: false }) : "--:--:--"}
      </div>
      <div className="text-xs text-muted-foreground">
        {now ? now.toLocaleDateString("zh-TW", { year: "numeric", month: "long", day: "numeric", weekday: "short" }) : "\u00a0"}
      </div>
    </div>
  );
}

function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const d = localStorage.getItem("uts-theme") === "dark";
    setDark(d);
    document.documentElement.classList.toggle("dark", d);
  }, []);
  const toggle = () => {
    const d = !dark;
    setDark(d);
    document.documentElement.classList.toggle("dark", d);
    localStorage.setItem("uts-theme", d ? "dark" : "light");
  };
  return (
    <Button variant="station" size="station"
      onClick={toggle}
      aria-label={dark ? "切換為淺色模式" : "切換為深色模式"}
      className="grid size-14 place-items-center rounded-2xl bg-secondary text-foreground transition-colors hover:bg-accent active:scale-95"
    >
      {dark ? <Sun className="size-6" /> : <Moon className="size-6" />}
    </Button>
  );
}

const navItem =
  "flex h-14 items-center gap-2 rounded-2xl px-6 text-base font-medium text-muted-foreground transition-all hover:text-foreground";

export function TopBar() {
  const { data } = useQuery({ queryKey: ["system"], queryFn: getSystemStatus, refetchInterval: 10000 });
  const db = data?.database;
  return (
    <header className="station-header flex h-24 shrink-0 items-center gap-6 px-10">
      <div className="flex min-w-0 items-center gap-4">
        <div className="grid size-12 shrink-0 place-items-center rounded-xl border-2 border-dashed border-border text-xs font-semibold text-muted-foreground">
          LOGO
        </div>
        <div className="min-w-0">
          <div className="truncate text-lg font-semibold">通用測試站</div>
          <div className="truncate text-xs text-muted-foreground">Universal Test Station · UTS-01</div>
        </div>
      </div>

      <nav className="station-nav ml-6 flex gap-1 rounded-3xl bg-secondary p-1">
        <Link to="/" className={navItem} activeOptions={{ exact: true }} activeProps={{ className: "bg-card text-foreground shadow-card" }}>
          <LayoutGrid className="size-5" /> 裝置
        </Link>
        <Link to="/history" search={{ device: "all", result: "all", page: 1 }} className={navItem} activeProps={{ className: "bg-card text-foreground shadow-card" }}>
          <History className="size-5" /> 歷史紀錄
        </Link>
      </nav>

      <div className="station-system ml-auto flex items-center gap-4">
        <div className="system-item flex h-14 items-center gap-3 rounded-2xl bg-card px-5 shadow-card">
          <Database className="size-5 text-muted-foreground" />
          <Dot tone={db === undefined ? "warn" : db ? "ok" : "off"} />
          <span className={cn("text-sm font-medium", db === false && "text-destructive")}>
            {db === undefined ? "檢查中…" : db ? "資料庫已連線" : "資料庫未連線"}
          </span>
        </div>
        <div className="system-item flex h-14 items-center gap-3 rounded-2xl bg-card px-5 shadow-card">
          <UserRound className="size-5 text-muted-foreground" />
          <span className="text-sm font-medium">操作員：{OPERATOR}</span>
        </div>
        <ThemeToggle />
        <Clock />
      </div>
    </header>
  );
}
