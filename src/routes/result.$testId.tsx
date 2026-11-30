import { Button } from "@/components/ui/button";
import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Download, RotateCcw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { getTestResult, startTest, type TestResult } from "@/lib/api";
import { fmtDateTime, fmtElapsed } from "@/lib/format";
import { cn } from "@/lib/utils";
import { btnPrimary, btnSecondary } from "@/components/station/bits";

export const Route = createFileRoute("/result/$testId")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "測試結果 · 通用測試站" },
      { name: "description", content: "測試判定與量測摘要。" },
      { property: "og:title", content: "測試結果 · 通用測試站" },
      { property: "og:description", content: "測試判定與量測摘要。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResultPage,
});

function exportCsv(r: TestResult) {
  const rows = [
    ["測試編號", r.id], ["裝置", r.deviceName], ["判定", r.verdict], ["操作員", r.operator],
    ["開始時間", r.startedAt], ["結束時間", r.finishedAt], [],
    ["量測項目", "量測值", "單位", "下限", "上限", "結果"],
    ...r.measurements.map((m) => [m.name, String(m.value), m.unit, String(m.min), String(m.max), m.pass ? "PASS" : "FAIL"]),
  ];
  const csv = "\ufeff" + rows.map((row) => row.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${r.id}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  toast.success("已匯出 CSV");
}

function ResultPage() {
  const { testId } = Route.useParams();
  const navigate = useNavigate();
  const router = useRouter();
  const { data: r, isError } = useQuery({ queryKey: ["result", testId], queryFn: () => getTestResult(testId) });
  const retest = useMutation({
    mutationFn: (id: string) => startTest(id),
    onSuccess: ({ testId: id }) => navigate({ to: "/run/$testId", params: { testId: id } }),
    onError: (e) => toast.error(e instanceof Error ? e.message : "無法開始測試"),
  });

  if (isError)
    return (
      <div className="grid h-full place-items-center text-center">
        <div>
          <p className="text-xl font-semibold">找不到測試結果</p>
          <Link to="/" className={cn(btnSecondary, "mt-6")}>返回裝置選擇</Link>
        </div>
      </div>
    );
  if (!r) return <div className="grid h-full place-items-center text-muted-foreground">載入中…</div>;

  const pass = r.verdict === "PASS";
  const failed = r.measurements.filter((m) => !m.pass).length;

  return (
    <div className="result-layout grid h-full grid-cols-[30rem_minmax(0,1fr)] gap-8 pt-4">
      <section className="result-summary flex flex-col gap-6">
        <div className={cn("result-badge flex flex-1 flex-col items-center justify-center rounded-3xl p-10 shadow-card", pass ? "bg-success-soft" : "bg-danger-soft")}>
          {pass ? <CheckCircle2 className="size-24 text-success" strokeWidth={1.5} /> : <XCircle className="size-24 text-destructive" strokeWidth={1.5} />}
          <div className={cn("mt-4 text-8xl font-extrabold tracking-tight", pass ? "text-success" : "text-destructive")}>{r.verdict}</div>
          <div className="mt-3 text-lg text-foreground/80">
            {pass ? "所有量測項目皆符合規格" : `${failed} 項量測超出規格`}
          </div>
        </div>
        <div className="result-info grid grid-cols-2 gap-4 rounded-3xl bg-card p-6 shadow-card text-sm">
          <Info label="裝置" value={r.deviceName} />
          <Info label="測試編號" value={r.id} mono />
          <Info label="完成時間" value={fmtDateTime(r.finishedAt)} />
          <Info label="測試時長" value={fmtElapsed(r.durationMs)} mono />
          <Info label="操作員" value={r.operator} />
        </div>
      </section>

      <section className="flex min-h-0 flex-col gap-6">
        <div className="measurement-table min-h-0 flex-1 overflow-auto rounded-3xl bg-card shadow-card">
          <div className="px-8 pt-7 pb-4 text-xl font-semibold">量測摘要</div>
          <table className="w-full text-left text-lg">
            <thead className="text-sm text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-8 py-3 font-medium">量測項目</th>
                <th className="px-4 py-3 text-right font-medium">量測值</th>
                <th className="px-4 py-3 text-right font-medium">規格範圍</th>
                <th className="px-8 py-3 text-right font-medium">結果</th>
              </tr>
            </thead>
            <tbody>
              {r.measurements.map((m) => (
                <tr key={m.name} className={cn("border-b border-border last:border-0", !m.pass && "bg-danger-soft/60")}>
                  <td className="px-8 py-5 font-medium">{m.name}</td>
                  <td className={cn("px-4 py-5 text-right font-mono tabular-nums", !m.pass && "font-semibold text-destructive")}>
                    {m.value} <span className="text-sm text-muted-foreground">{m.unit}</span>
                  </td>
                  <td className="px-4 py-5 text-right font-mono text-base tabular-nums text-muted-foreground">{m.min} ~ {m.max}</td>
                  <td className="px-8 py-5 text-right">
                    <span className={cn("rounded-full px-3 py-1 text-sm font-semibold", m.pass ? "bg-success-soft text-success" : "bg-destructive text-destructive-foreground")}>
                      {m.pass ? "PASS" : "FAIL"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="result-actions flex justify-end gap-4">
          <Button variant="station" size="station" className={btnSecondary} onClick={() => navigate({ to: "/" })}><ArrowLeft className="size-5" /> 返回</Button>
          <Button variant="station" size="station" className={btnSecondary} onClick={() => exportCsv(r)}><Download className="size-5" /> 匯出 CSV</Button>
          <Button variant="station" size="station" className={btnPrimary} disabled={retest.isPending} onClick={() => retest.mutate(r.deviceId)}><RotateCcw className="size-5" /> 重新測試</Button>
        </div>
      </section>
    </div>
  );
}

function Info({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="min-w-0 p-2">
      <div className="text-muted-foreground">{label}</div>
      <div className={cn("mt-1 truncate text-base font-semibold", mono && "font-mono")}>{value}</div>
    </div>
  );
}
