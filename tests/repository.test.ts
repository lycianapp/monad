import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { Repository } from "../src/server/repository";

it("persists history and hotel limits across connections, and prevents overlapping runs", () => {
  const directory = mkdtempSync(join(tmpdir(), "smart-hc-test-"));
  const path = join(directory, "test.sqlite");
  const store = new Repository(path);
  let reopened: Repository | undefined;
  try {
    const run = store.beginRun("simulation");
    expect(() => store.beginRun("llm")).toThrow("already active");
    store.append(run, {
      hotelId: "hotel-001",
      sessionId: "session-001",
      status: "NEGOTIATING",
      at: new Date().toISOString(),
      message: "Session started",
    });
    const limits = {
      minRateCents: 7_800,
      openingRateCents: 9_800,
      maxAllotment: 50,
      minReleaseDays: 7,
      minDepositBasisPoints: 1_500,
    };
    store.saveHotelConstraints("hotel-001", limits);
    store.complete(run);
    reopened = new Repository(path);
    expect(reopened.runs()[0].events[0].sessionId).toBe("session-001");
    expect(reopened.runs()[0].status).toBe("COMPLETE");
    expect(
      reopened.hotelConstraints("hotel-001", { ...limits, maxAllotment: 1 }),
    ).toEqual(limits);
    expect(() => reopened!.beginRun("llm")).not.toThrow();
  } finally {
    reopened?.close();
    store.close();
    rmSync(directory, { recursive: true });
  }
});

it("recovers expired active runs during reads so the UI can start a new run", () => {
  const store = new Repository(":memory:");
  const run = store.beginRun("llm");
  store.append(run, {
    hotelId: "hotel-001",
    sessionId: "interrupted",
    status: "NEGOTIATING",
    at: new Date().toISOString(),
    message: "Started",
  });
  const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 181_000);
  try {
    const restored = store.runs()[0];
    expect(restored.status).toBe("COMPLETE");
    expect(restored.events.at(-1)?.status).toBe("FAILED");
    expect(() => store.beginRun("simulation")).not.toThrow();
  } finally {
    clock.mockRestore();
    store.close();
  }
});
