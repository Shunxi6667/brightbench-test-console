import { afterEach, describe, expect, it, vi } from "vitest";
import { getDevices, startTest, getTestStatus, getTestResult, getHistory, stopTest } from "@/lib/api";

afterEach(() => vi.useRealTimers());
async function advance<T>(promise: Promise<T>, ms = 400) {
  await vi.advanceTimersByTimeAsync(ms);
  return promise;
}
describe("Station mock API", () => {
  it("offers Device A, B, C and prevents starting offline Device C", async () => {
    vi.useFakeTimers();
    const devices = await advance(getDevices());
    expect(devices.map(d => d.name)).toEqual(["Device A", "Device B", "Device C"]);
    expect(devices.find(d => d.id === "dev-c")?.online).toBe(false);
    await expect(startTest("dev-c")).rejects.toThrow("裝置離線");
  });
  it("completes a test, stores its history, and returns measurement bounds", async () => {
    vi.useFakeTimers();
    const { testId } = await advance(startTest("dev-a"));
    await vi.advanceTimersByTimeAsync(18000);
    const status = await advance(getTestStatus(testId));
    expect(status.state).toBe("completed");
    expect(status.progress).toBe(1);
    const result = await advance(getTestResult(testId));
    expect(result.deviceName).toBe("Device A");
    expect(result.measurements).toHaveLength(5);
    expect(result.measurements.every(m => m.pass === (m.value >= m.min && m.value <= m.max))).toBe(true);
    expect((await advance(getHistory())).some(h => h.id === testId)).toBe(true);
  });
  it("Stop freezes progress and never records an aborted test as PASS or FAIL", async () => {
    vi.useFakeTimers();
    const { testId } = await advance(startTest("dev-b"));
    await advance(stopTest(testId));
    await vi.advanceTimersByTimeAsync(20000);
    const status = await advance(getTestStatus(testId));
    expect(status.state).toBe("aborted");
    expect(status.progress).toBeLessThan(1);
    expect((await advance(getHistory())).some(h => h.id === testId)).toBe(false);
  });
});
