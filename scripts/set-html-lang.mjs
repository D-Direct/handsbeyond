// After `next build`: give Sinhala and Tamil pages the right <html lang>.
// All pages share one outer layout (src/app/layout.tsx) that says lang="en";
// pages under out/si/ and out/ta/ are changed here to lang="si" / lang="ta",
// so browsers, screen readers and Google know the page's language.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const out = new URL("../out/", import.meta.url).pathname;
let changed = 0;

function walk(dir, lang) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, lang);
    else if (name.endsWith(".html")) {
      const html = readFileSync(p, "utf8");
      const next = html.replace(/<html lang="en"/, `<html lang="${lang}"`);
      if (next !== html) {
        writeFileSync(p, next);
        changed++;
      }
    }
  }
}

for (const lang of ["si", "ta"]) {
  try {
    walk(join(out, lang), lang);
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
}
console.log(`set-html-lang: ${changed} Sinhala/Tamil pages updated`);
