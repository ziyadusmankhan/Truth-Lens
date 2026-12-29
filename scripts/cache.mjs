import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const files = [
  "/",
  ...(await readdir("dist/assets")).map((f) => "/assets/" + f),
];
const optional = (await readdir("dist/ocr").catch(() => [])).map(
  (f) => "/ocr/" + f,
);
const hash = createHash("sha256")
  .update(JSON.stringify([files, optional]))
  .update(await readFile("dist/index.html"))
  .digest("hex")
  .slice(0, 14);
await writeFile(
  "dist/sw.js",
  `
const name='truthlens-${hash}',files=${JSON.stringify(files)},optional=${JSON.stringify(optional)}
self.addEventListener('install',event=>event.waitUntil(caches.open(name).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('truthlens-')&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',event=>{
const url=new URL(event.request.url)
if(event.request.method!=='GET'||url.origin!==location.origin||url.search)return
if(files.includes(url.pathname)||optional.includes(url.pathname))event.respondWith(caches.open(name).then(async cache=>{
 const existing=await cache.match(url.pathname)
 if(existing)return existing
 const response=await fetch(event.request)
 if(optional.includes(url.pathname)&&response.ok)await cache.put(url.pathname,response.clone())
 return response
}))
})
`,
);
