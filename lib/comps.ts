import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { CompsData } from "./comp-views";

export * from "./comp-views";

export function getComps(setId: string): CompsData | null {
  const file = join(process.cwd(), "data", "comps", `set-${setId}.json`);
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, "utf8")) as CompsData;
}
