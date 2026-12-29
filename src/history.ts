import type { Report } from "./core";
export function history(
  action: "save" | "list" | "delete",
  report?: Report,
): Promise<Report[]> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("truthlens-device", 1);
    open.onupgradeneeded = () =>
      open.result.createObjectStore("checks", { keyPath: "time" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result,
        tx = db.transaction("checks", "readwrite"),
        store = tx.objectStore("checks");
      if (action === "save" && report && report.mode !== "web")
        store.put(report);
      if (action === "delete" && report) store.delete(report.time);
      const rows = store.getAll();
      tx.oncomplete = () => {
        db.close();
        resolve(rows.result.reverse());
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
