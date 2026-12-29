import { execFileSync } from "node:child_process";
import { mkdir, readdir, copyFile, writeFile } from "node:fs/promises";
import { basename } from "node:path";
const root = ".tmp/resources";
await mkdir(root, { recursive: true });
const ocr = process.argv.includes("--ocr");
const packs = ocr
  ? [
      "tesseract.js@7.0.0",
      "tesseract.js-core@7.0.0",
      "@tesseract.js-data/eng@1.0.0",
      "@tesseract.js-data/urd@1.0.0",
    ]
  : [
      "@fontsource-variable/space-grotesk@5",
      "@fontsource-variable/noto-sans-arabic@5",
    ];
execFileSync(
  process.execPath,
  [
    process.env.npm_execpath,
    "install",
    "--prefix",
    root,
    "--ignore-scripts",
    "--no-audit",
    "--no-fund",
    ...packs,
  ],
  { stdio: "inherit" },
);
const modules = root + "/node_modules/";
async function license(pkg, dest) {
  const name = (await readdir(modules + pkg)).find((n) =>
    /^(license|ofl)(\.txt|\.md)?$/i.test(n),
  );
  if (name)
    await copyFile(
      modules + pkg + "/" + name,
      dest + "/" + basename(pkg) + "-license.txt",
    );
}
if (ocr) {
  const dest = "public/ocr";
  await mkdir(dest, { recursive: true });
  for (const f of ["tesseract.min.js", "worker.min.js"])
    await copyFile(modules + "tesseract.js/dist/" + f, dest + "/" + f);
  const core = modules + "tesseract.js-core/";
  for (const name of await readdir(core))
    if (name.endsWith(".wasm.js"))
      await copyFile(core + name, dest + "/" + name);
  for (const lang of ["eng", "urd"]) {
    const dir = modules + "@tesseract.js-data/" + lang + "/";
    const options = await readdir(dir);
    const selected =
      options.find((n) => n === "4.0.0_best_int") ??
      options.find((n) => n.startsWith("4."));
    if (!selected) throw Error("Missing language pack " + lang);
    await copyFile(
      dir + selected + "/" + lang + ".traineddata.gz",
      dest + "/" + lang + ".traineddata.gz",
    );
  }
  for (const name of [
    "tesseract.js",
    "tesseract.js-core",
    "@tesseract.js-data/eng",
    "@tesseract.js-data/urd",
  ])
    await license(name, dest);
} else {
  let css = "";
  for (const [family, file, script] of [
    ["Space Grotesk", "space-grotesk", "latin"],
    ["Noto Sans Arabic", "noto-sans-arabic", "arabic"],
  ]) {
    const pkg = "@fontsource-variable/" + file;
    const font = file + "-" + script + "-wght-normal.woff2";
    await copyFile(modules + pkg + "/files/" + font, "src/fonts/" + font);
    await license(pkg, "public");
    css +=
      '@font-face{font-family:"' +
      family +
      '";src:url("./' +
      font +
      '") format("woff2");font-weight:100 900;font-display:swap}\n';
  }
  await writeFile("src/fonts/optional.css", css);
}
console.log("Resources prepared. Rebuild the app.");
