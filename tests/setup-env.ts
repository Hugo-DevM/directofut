import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const envPath = path.resolve(__dirname, "..", ".env.local");

if (existsSync(envPath)) {
  const content = readFileSync(envPath, "utf8");

  for (const line of content.split("\n")) {
    const match = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (!match) continue;
    const [, key, value] = match;
    if (process.env[key] === undefined) {
      process.env[key] = value.trim();
    }
  }
}
