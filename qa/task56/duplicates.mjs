// Count repeated five-line windows across files, including overlapping matches.
import { readdirSync, readFileSync } from "node:fs";

const sources = ["functions", "cloudflare"].flatMap(dir => readdirSync(dir, { recursive: true })
  .filter(file => /\.m?js$/.test(file)).map(file => dir + "/" + file));
const windows = new Map();
for (const file of sources) {
  const lines = readFileSync(file, "utf8").split("\n").map(line => line.trim()).filter(Boolean);
  for (let i = 4; i < lines.length; i++) {
    const key = lines.slice(i - 4, i + 1).join("\n");
    if (!windows.has(key)) windows.set(key, new Set());
    windows.get(key).add(file);
  }
}
const repeats = [...windows.values()].filter(files => files.size > 1);
console.log({ sources: sources.length, repeatedWindows: repeats.length,
  extraCopies: repeats.reduce((sum, files) => sum + files.size - 1, 0) });
