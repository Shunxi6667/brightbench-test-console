import { Button } from "@/components/ui/button";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { Play, Wifi, WifiOff } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { getDevices, startTest } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { btnPrimary, DeviceIcon, Dot, VerdictChip } from "@/components/station/bits";

const devicesQuery = queryOptions({ queryKey: ["devices"], queryFn: getDevices });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "裝置選擇 · 通用測試站" },
      { name: "description", content: "選擇待測裝置並開始測試。" },
      { property: "og:title", content: "裝置選擇 · 通用測試站" },
      { property: "og:description", content: "選擇待測裝置並開始測試。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(devicesQuery),
  component: Home,
});

function Home() {
  const { data: devices } = useSuspenseQuery(devicesQuery);
  const [selected, setSelected] = useState<string>(devices.find((d) => d.online)?.id ?? "");
  const navigate = useNavigate();
  const sel = devices.find((d) => d.id === selected);
  const start = useMutation({
    mutationFn: (id: string) => startTest(id),
    onSuccess: ({ testId }) => navigate({ to: "/run/$testId", params: { testId } }),
    onError: (e) => toast.error(e instanceof Error ? e.message : "無法開始測試"),
  });

  return (
    <div className="station-home flex h-full flex-col">
      <div className="pt-4">
        <h1 className="text-3xl font-bold tracking-tight">選擇待測裝置</h1>
        <p className="mt-1 text-base text-muted-foreground">UTS-01 · 裝置總覽</p>
      </div>

      <div className="device-row flex min-h-0 flex-1 items-center justify-center gap-10" role="radiogroup" aria-label="裝置">
        {devices.map((d) => {
          const active = d.id === selected;
          return (
            <Button variant="station" size="station"
              key={d.id}
              role="radio"
              aria-checked={active}
              onClick={() => setSelected(d.id)}
              className={cn(
                "device-card flex h-[26rem] w-[22rem] flex-col rounded-3xl bg-card p-8 text-left shadow-card transition-all duration-300 focus-visible:outline-hidden",
                active ? "scale-105 shadow-selected" : "hover:-translate-y-1",
                !d.online && "opacity-70",
              )}
            >
              <div className="flex items-start justify-between">
                <div className={cn("grid size-20 place-items-center rounded-2xl transition-colors", active ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground")}>
                  <DeviceIcon kind={d.kind} className="size-10" />
                </div>
                <span className={cn("flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium", d.online ? "bg-success-soft text-success" : "bg-muted text-muted-foreground")}>
                  {d.online ? <Wifi className="size-4" /> : <WifiOff className="size-4" />}
                  {d.online ? "在線" : "離線"}
                </span>
              </div>
              <div className="mt-8">
                <div className="text-3xl font-bold tracking-tight">{d.name}</div>
                <div className="mt-1 text-base text-muted-foreground">{d.model}</div>
              </div>
              <div className="mt-auto rounded-2xl bg-muted p-5">
                <div className="text-sm text-muted-foreground">上次測試結果</div>
                <div className="mt-2 flex items-center justify-between">
                  <VerdictChip verdict={d.lastResult} />
                  <span className="text-sm tabular-nums text-muted-foreground">{d.lastTestedAt ? fmtDateTime(d.lastTestedAt) : "尚無紀錄"}</span>
                </div>
              </div>
            </Button>
          );
        })}
      </div>

      <div className="home-actions flex items-center justify-center gap-6 pb-2">
        <div className="flex items-center gap-3 text-base text-muted-foreground">
          <Dot tone={sel?.online ? "ok" : "off"} />
          {sel ? `已選擇：${sel.name}` : "尚未選擇裝置"}
        </div>
        <Button variant="station" size="station" className={cn(btnPrimary, "h-[4.5rem] min-w-80 text-xl")} disabled={!sel?.online || start.isPending} onClick={() => sel && start.mutate(sel.id)}>
          <Play className="size-6 fill-current" />
          {start.isPending ? "啟動中…" : "開始測試"}
        </Button>
      </div>
    </div>
  );
}
