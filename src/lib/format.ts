const tz = "Asia/Taipei";
export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("zh-TW", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
export const fmtElapsed = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
export const fmtLogTime = (ms: number) => `${(ms / 1000).toFixed(1).padStart(5, "0")}s`;
