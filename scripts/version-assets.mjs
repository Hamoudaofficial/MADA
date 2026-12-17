// Asset versioning: index.html references /src/* with ?v=<content-hash>.
// HTML is served no-cache, so the first refresh after a deploy fetches the
// new HTML, sees new asset URLs, and downloads fresh JS/CSS exactly once;
// between deploys the versioned assets are immutable-cached for a year.
// Run after changing anything under src/:  npm run assets:version
// smoke-check recomputes the hash and fails if index.html is stale.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = new URL("..", import.meta.url).pathname;

export function assetVersion() {
  const h = createHash("sha256");
  for (const dir of ["src/js", "src/styles"]) {
    for (const f of readdirSync(join(root, dir)).sort()) {
      h.update(dir + "/" + f + "\0");
      h.update(readFileSync(join(root, dir, f)));
      h.update("\0");
    }
  }
  return h.digest("hex").slice(0, 10);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const v = assetVersion();
  const p = join(root, "index.html");
  const html = readFileSync(p, "utf8");
  let n = 0;
  const out = html.replace(/((?:src|href)="\/src\/[^"?]+)(?:\?v=[^"]*)?"/g,
    (_, ref) => { n++; return `${ref}?v=${v}"`; });
  writeFileSync(p, out);
  console.log(`versioned ${n} asset references -> ?v=${v}`);
}
