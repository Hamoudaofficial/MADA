// Asset versioning: index.html references /src/* with ?v=<content-hash>,
// hashed per file. HTML is served no-cache, so the first refresh after a
// deploy fetches the new HTML and downloads only the assets whose own
// content changed; unchanged files keep their URL and stay in the
// immutable year-long cache instead of being invalidated by a sibling edit.
// Run after changing anything under src/:  npm run assets:version
// smoke-check recomputes each file's hash and fails if index.html is stale.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = new URL("..", import.meta.url).pathname;

// Hash of one asset's own bytes. Accepts "src/js/x.js" or "/src/js/x.js"
// (a stale ?v=... suffix is ignored).
export function fileVersion(relPath) {
  const rel = relPath.replace(/^\//, "").split("?")[0];
  return createHash("sha256").update(readFileSync(join(root, rel)))
    .digest("hex").slice(0, 10);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const p = join(root, "index.html");
  const html = readFileSync(p, "utf8");
  let n = 0;
  const versions = new Set();
  const out = html.replace(/((?:src|href|data-src)="(\/src\/[^"?]+))(?:\?v=[^"]*)?"/g,
    (_, ref, path) => {
      n++;
      const v = fileVersion(path);
      versions.add(v);
      return `${ref}?v=${v}"`;
    });
  writeFileSync(p, out);
  console.log(`versioned ${n} asset references with ${versions.size} per-file hashes`);
}
