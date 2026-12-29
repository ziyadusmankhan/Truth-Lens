import { readFile, writeFile } from "node:fs/promises";
const path = new URL("../src/collection.json", import.meta.url);
const db = JSON.parse(await readFile(path, "utf8"));
for (const doc of db.items) {
  const url = new URL(doc.url);
  if (url.origin !== "https://science.nasa.gov") throw Error("Unapproved host");
  const res = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw Error(String(res.status));
  const text = (await res.text())
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(?:nbsp|#160);/g, " ")
    .replace(/&(?:mdash|#8212);/g, "—")
    .replace(/&#(?:39|8217);/g, "'")
    .replace(/\s+/g, " ");
  if (!text.includes(doc.text))
    throw Error("Review changed passage before updating " + doc.url);
}
db.retrieved = new Date().toISOString();
await writeFile(path, JSON.stringify(db, null, 2) + "\n");
