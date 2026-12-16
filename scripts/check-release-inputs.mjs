import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { generatedFiles, readStorefrontData } from "./lib/storefront-media.mjs";

const archive = "wordpress/storefront-snapshot.json.gz";
const git = (...args) => execFileSync("git", ["--no-optional-locks", ...args], { encoding: "utf8" });
const changes = git("status", "--porcelain", "--untracked-files=all", "--",
    ".github/workflows", "src", "scripts", "public", "tests", "wordpress", "worker", "migrations",
    "package.json", "pnpm-lock.yaml", "tsconfig.json", "next.config.ts", "postcss.config.mjs", "wrangler.jsonc");
if (changes) {
    console.error("Release inputs differ from HEAD. Validate the intended release in a clean checkout.\n" + changes);
    process.exit(1);
}
git("ls-files", "--error-unmatch", "--", archive, ...generatedFiles,
    "scripts/prepare-cms.mjs", "scripts/test-cms-export.mjs", "tests/cms-snapshot.test.mjs", "tests/worker-safety.test.mjs");
const { data } = JSON.parse(gunzipSync(await readFile(archive)).toString("utf8"));
const files = await readStorefrontData();
for (const file of generatedFiles) {
    assert(files[file].replaceAll("\r\n", "\n") === data[file]?.replaceAll("\r\n", "\n"), `Storefront snapshot differs from ${file}`);
}
console.log("Git release inputs and storefront data verified.");
