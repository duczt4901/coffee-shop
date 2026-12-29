// Production also supports pnpm build directly for automatic Git deployments.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

const target = process.argv[2] ?? "production";
assert(["preview", "production"].includes(target), "Unknown release target");
const build = spawnSync("pnpm", ["build"], {
    env: { ...process.env, WORKERS_CI: "1", LAVUON_RELEASE_TARGET: target },
    stdio: "inherit", shell: process.platform === "win32",
});
if (build.error) throw build.error;
process.exitCode = build.status ?? 1;
