import { Button } from "@/components/ui/button";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, ChevronRightIcon } from "lucide-react";
import { getDevices, getHistory } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { VerdictChip } from "@/components/station/bits";

const historyQuery = queryOptions({ queryKey: ["history"], queryFn: getHistory });
const PAGE_SIZE = 8;

export const Route = createFileRoute("/history")({
  validateSearch: (search: Record<string, unknown>) => ({
    device: typeof search["device"] === "string" ? search["device"] : "all",
    result: typeof search["result"] === "string" ? search["result"] : "all",
    page: typeof search["page"] === "number" ? search["page"] : 1,
  }),
  head: () => ({
    meta: [
      { title: "歷史紀錄 · 通用測試站" },
      { name: "description", content: "過去的測試紀錄，可依裝置與結果篩選。" },
      { property: "og:title", content: "歷史紀錄 · 通用測試站" },
      { property: "og:description", content: "過去的測試紀錄，可依裝置與結果篩選。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(historyQuery),
  component: HistoryPage,
});

function Seg({ value, options, onChange, label }: { value: string; options: { v: string; l: string }[]; onChange: (v: string) => void; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="flex gap-1 rounded-2xl bg-secondary p-1" role="group" aria-label={label}>
        {options.map((o) => (
          <Button variant="station" size="station"
            key={o.v}
            aria-pressed={value === o.v}
            onClick={() => onChange(o.v)}
            className={cn("h-14 min-w-20 rounded-xl px-5 text-base font-medium transition-all", value === o.v ? "bg-card text-foreground shadow-card" : "text-muted-foreground hover:text-foreground")}
          >
            {o.l}
          </Button>
        ))}
      </div>
    </div>
  );
}

function HistoryPage() {
  const { data } = useSuspenseQuery(historyQuery);
  const devices = useQuery({ queryKey: ["devices"], queryFn: getDevices });
  const { device, result, page } = Route.useSearch();
  const navigate = Route.useNavigate();
  const rows = data.filter((h) => (device === "all" || h.deviceId === device) && (result === "all" || h.verdict === result));
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const p = Math.min(Math.max(1, page), pages);
  const visible = rows.slice((p - 1) * PAGE_SIZE, p * PAGE_SIZE);
  const go = useNavigate();
  const set = (patch: Partial<{ device: string; result: string; page: number }>) =>
    navigate({ to: ".", search: (prev) => ({ ...prev, page: 1, ...patch }) });

  return (
    <div className="history-layout flex h-full flex-col gap-6 pt-4">
      <div className="history-heading flex items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">歷史紀錄</h1>
          <p className="mt-1 text-base text-muted-foreground">共 {rows.length} 筆測試紀錄</p>
        </div>
        <div className="history-filters flex gap-8">
          <Seg label="裝置" value={device} onChange={(v) => set({ device: v })}
            options={[{ v: "all", l: "全部" }, ...(devices.data ?? []).map((d) => ({ v: d.id, l: d.name.replace("Device ", "") }))]} />
          <Seg label="結果" value={result} onChange={(v) => set({ result: v })}
            options={[{ v: "all", l: "全部" }, { v: "PASS", l: "PASS" }, { v: "FAIL", l: "FAIL" }]} />
        </div>
      </div>

      <div className="history-table min-h-0 flex-1 overflow-auto rounded-3xl bg-card shadow-card">
        <table className="w-full text-left text-lg">
          <thead className="text-sm text-muted-foreground">
            <tr className="border-b border-border">
              <th className="px-8 py-4 font-medium">測試編號</th>
              <th className="px-4 py-4 font-medium">裝置</th>
              <th className="px-4 py-4 font-medium">時間</th>
              <th className="px-4 py-4 font-medium">結果</th>
              <th className="px-4 py-4 font-medium">操作員</th>
              <th className="w-16" />
            </tr>
          </thead>
          <tbody>
            {visible.map((h) => (
              <tr
                key={h.id}
                tabIndex={0}
                onClick={() => go({ to: "/result/$testId", params: { testId: h.id } })}
                onKeyDown={(e) => e.key === "Enter" && go({ to: "/result/$testId", params: { testId: h.id } })}
                className="h-[4.25rem] cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-muted active:bg-accent"
              >
                <td className="px-8 font-mono text-base">{h.id}</td>
                <td className="px-4 font-medium">{h.deviceName}</td>
                <td className="px-4 tabular-nums text-muted-foreground">{fmtDateTime(h.startedAt)}</td>
                <td className="px-4"><VerdictChip verdict={h.verdict} /></td>
                <td className="px-4">{h.operator}</td>
                <td className="pr-6 text-muted-foreground"><ChevronRightIcon className="size-5" /></td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr><td colSpan={6} className="py-20 text-center text-muted-foreground">沒有符合條件的紀錄</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-end gap-4">
        <span className="text-base tabular-nums text-muted-foreground">第 {p} / {pages} 頁</span>
        <Button variant="station" size="station" aria-label="上一頁" disabled={p <= 1} onClick={() => set({ device, result, page: p - 1 })} className="grid size-14 place-items-center rounded-2xl bg-card shadow-card disabled:opacity-40"><ChevronLeft className="size-6" /></Button>
        <Button variant="station" size="station" aria-label="下一頁" disabled={p >= pages} onClick={() => set({ device, result, page: p + 1 })} className="grid size-14 place-items-center rounded-2xl bg-card shadow-card disabled:opacity-40"><ChevronRight className="size-6" /></Button>
      </div>
    </div>
  );
}
