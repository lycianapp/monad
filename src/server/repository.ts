import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import type { NegotiationEvent } from "../domain/negotiation";
import type { HotelConstraints } from "../negotiation/validator";

export type SavedRun = {
  id: string;
  mode: "llm" | "simulation";
  createdAt: string;
  status: "RUNNING" | "COMPLETE";
  events: NegotiationEvent[];
};

export class Repository {
  private readonly db: DatabaseSync;
  constructor(path: string) {
    this.db = new DatabaseSync(path);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA busy_timeout = 5000;
      CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, mode TEXT NOT NULL, created_at TEXT NOT NULL, status TEXT NOT NULL);
      CREATE UNIQUE INDEX IF NOT EXISTS one_active_run ON runs(status) WHERE status = 'RUNNING';
      CREATE TABLE IF NOT EXISTS events (sequence INTEGER PRIMARY KEY AUTOINCREMENT, run_id TEXT NOT NULL REFERENCES runs(id), payload TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS hotel_constraints (hotel_id TEXT PRIMARY KEY, payload TEXT NOT NULL);
    `);
  }

  private recoverExpiredRuns() {
    const cutoff = new Date(Date.now() - 180_000).toISOString();
    const stale = this.db
      .prepare(
        "SELECT id FROM runs WHERE status = 'RUNNING' AND created_at < ?",
      )
      .all(cutoff);
    for (const row of stale) {
      const events = this.events(String(row.id));
      for (const hotelId of new Set(events.map((event) => event.hotelId))) {
        const latest = events
          .filter((event) => event.hotelId === hotelId)
          .at(-1)!;
        if (latest.status === "NEGOTIATING")
          this.append(String(row.id), {
            ...latest,
            offer: undefined,
            status: "FAILED",
            message:
              "Session interrupted before completion. Start a new run to retry.",
            at: new Date().toISOString(),
          });
      }
      this.complete(String(row.id));
    }
  }

  beginRun(mode: SavedRun["mode"]) {
    this.recoverExpiredRuns();
    const id = randomUUID();
    try {
      this.db
        .prepare("INSERT INTO runs VALUES (?, ?, ?, 'RUNNING')")
        .run(id, mode, new Date().toISOString());
    } catch (cause) {
      if (this.db.prepare("SELECT id FROM runs WHERE status = 'RUNNING'").get())
        throw new Error(
          "A negotiation run is already active. Wait for it to finish.",
        );
      throw cause;
    }
    return id;
  }

  append(runId: string, event: NegotiationEvent) {
    this.db
      .prepare("INSERT INTO events(run_id, payload) VALUES (?, ?)")
      .run(runId, JSON.stringify(event));
  }
  complete(runId: string) {
    this.db
      .prepare("UPDATE runs SET status = 'COMPLETE' WHERE id = ?")
      .run(runId);
  }
  private events(runId: string): NegotiationEvent[] {
    return this.db
      .prepare("SELECT payload FROM events WHERE run_id = ? ORDER BY sequence")
      .all(runId)
      .map((row) => JSON.parse(String(row.payload)));
  }
  runs(): SavedRun[] {
    this.recoverExpiredRuns();
    return this.db
      .prepare("SELECT * FROM runs ORDER BY created_at DESC LIMIT 10")
      .all()
      .map((row) => ({
        id: String(row.id),
        mode: row.mode as SavedRun["mode"],
        createdAt: String(row.created_at),
        status: row.status as SavedRun["status"],
        events: this.events(String(row.id)),
      }));
  }
  hotelConstraints(id: string, defaults: HotelConstraints): HotelConstraints {
    const row = this.db
      .prepare("SELECT payload FROM hotel_constraints WHERE hotel_id = ?")
      .get(id);
    return row ? JSON.parse(String(row.payload)) : defaults;
  }
  saveHotelConstraints(id: string, constraints: HotelConstraints) {
    this.db
      .prepare(
        "INSERT INTO hotel_constraints VALUES (?, ?) ON CONFLICT(hotel_id) DO UPDATE SET payload = excluded.payload",
      )
      .run(id, JSON.stringify(constraints));
  }
  close() {
    this.db.close();
  }
}
