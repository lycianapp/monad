import "server-only";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { Repository } from "./repository";

const globalStore = globalThis as unknown as { smartHcRepository?: Repository };
export function repository() {
  if (!globalStore.smartHcRepository) {
    const directory = join(process.cwd(), ".data");
    mkdirSync(directory, { recursive: true });
    globalStore.smartHcRepository = new Repository(
      join(directory, "smart-hc.sqlite"),
    );
  }
  return globalStore.smartHcRepository;
}
