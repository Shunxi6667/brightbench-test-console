import { Button } from "@/components/ui/button";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Square, Timer } from "lucide-react";
import { useEffect, useRef } from "react";
import { getDevices, getTestStatus, stopTest } from "@/lib/api";
import { fmtElapsed, fmtLogTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { btnDanger, btnSecondary, DeviceIcon } from "@/components/station/bits";

export const Route = createFileRoute("/run/$testId")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "測試進行中 · 通用測試站" },
      { name: "description", content: "即時測試進度與日誌。" },
      { property: "og:title", content: "測試進行中 · 通用測試站" },
      { property: "og:description", content: "即時測試進度與日誌。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RunPage,
});

const levelTone = { INFO: "text-log-fg/70", OK: "text-success", WARN: "text-warning", ERROR: "text-destructive" } as const;

function RunPage() {
  const { testId } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const devices = useQuery({ queryKey: ["devices"], queryFn: getDevices });
  const status = useQuery({
    queryKey: ["status", testId],
    queryFn: () => getTestStatus(testId),
    refetchInterval: (q) => (q.state.data?.state === "running" ? 400 : false),
  });
  const stop = useMutation({
    mutationFn: () => stopTest(testId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["status", testId] }),
  });
  const s = status.data;
  const device = devices.data?.find((d) => d.id === s?.deviceId);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [s?.logs.length]);

  useEffect(() => {
    if (s?.state === "completed") {
      void qc.invalidateQueries({ queryKey: ["devices"] });
      void qc.invalidateQueries({ queryKey: ["history"] });
      const t = setTimeout(() => navigate({ to: "/result/$testId", params: { testId } }), 900);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [s?.state, navigate, qc, testId]);

  if (status.isError)
    return (
      <div className="grid h-full place-items-center">
        <div className="text-center">
          <p className="text-xl font-semibold">找不到這筆測試</p>
          <Link to="/" className={cn(btnSecondary, "mt-6")}>返回裝置選擇</Link>
        </div>
      </div>
    );

  const pct = Math.round((s?.progress ?? 0) * 100);
  const aborted = s?.state === "aborted";

  return (
    <div className="run-layout grid h-full grid-cols-[26rem_minmax(0,1fr)] gap-8 pt-4">
      <section className="run-summary flex flex-col gap-6">
        <div className="rounded-3xl bg-card p-8 shadow-card">
          <div className="text-sm text-muted-foreground">待測裝置</div>
          <div className="mt-4 flex items-center gap-5">
            <div className="grid size-16 place-items-center rounded-2xl bg-primary text-primary-foreground">
              {device && <DeviceIcon kind={device.kind} className="size-8" />}
            </div>
            <div className="min-w-0">
              <div className="truncate text-2xl font-bold">{device?.name ?? "—"}</div>
              <div className="truncate text-sm text-muted-foreground">{device?.model}</div>
            </div>
          </div>
          <div className="mt-6 text-sm text-muted-foreground">測試編號 <span className="font-mono text-foreground">{testId}</span></div>
        </div>

        <div className="rounded-3xl bg-card p-8 shadow-card">
          <div className="flex items-center gap-2 text-sm text-muted-foreground"><Timer className="size-4" /> 經過時間</div>
          <div className="mt-2 font-mono text-6xl font-medium tabular-nums">{fmtElapsed(s?.elapsedMs ?? 0)}</div>
        </div>

        <div className="mt-auto">
          {aborted ? (
            <Link to="/" className={cn(btnSecondary, "h-20 w-full text-xl")}>返回裝置選擇</Link>
          ) : (
            <Button variant="station" size="station" className={cn(btnDanger, "h-20 w-full text-xl")} disabled={s?.state !== "running" || stop.isPending} onClick={() => stop.mutate()}>
              <Square className="size-6 fill-current" /> 停止測試
            </Button>
          )}
        </div>
      </section>

      <section className="flex min-h-0 flex-col gap-6">
        <div className="rounded-3xl bg-card p-8 shadow-card">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-sm text-muted-foreground">目前階段</div>
              <div className="mt-1 text-2xl font-semibold">
                {aborted ? "已中止" : s?.state === "completed" ? "測試完成，正在產生結果…" : s?.step ?? "準備中"}
              </div>
            </div>
            <div className="text-5xl font-bold tabular-nums text-primary">{pct}%</div>
          </div>
          <div className="mt-6 h-5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="測試進度">
            <div
              className={cn("h-full rounded-full transition-[width] duration-500", aborted ? "bg-destructive" : "bg-primary")}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl bg-log-bg shadow-card">
          <div className="flex items-center justify-between border-b border-log-fg/10 px-6 py-4 text-sm text-log-fg/70">
            <span className="font-medium">即時日誌</span>
            <span className="font-mono">{s?.logs.length ?? 0} 行</span>
          </div>
          <div ref={logRef} className="min-h-0 flex-1 overflow-y-auto px-6 py-4 font-mono text-[15px] leading-8 text-log-fg select-text">
            {s?.logs.map((l, i) => (
              <div key={i} className="grid grid-cols-[5rem_4.5rem_minmax(0,1fr)] gap-2">
                <span className="text-log-fg/40">{fmtLogTime(l.t)}</span>
                <span className={levelTone[l.level]}>[{l.level}]</span>
                <span>{l.text}</span>
              </div>
            ))}
            {s?.state === "running" && <div className="animate-pulse text-log-fg/40">▌</div>}
          </div>
        </div>
      </section>
    </div>
  );
}
