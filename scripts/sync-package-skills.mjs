#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");
const sourceSkillsDir = path.join(repoRoot, "skills");

const defaultTargets = [
  "server",
  "packages/adapters/claude-local",
  "packages/adapters/codex-local",
  "packages/adapters/cursor-local",
  "packages/adapters/opencode-local",
  "packages/adapters/pi-local",
];

function parseArgs(argv) {
  const targets = [];
  let clean = false;

  for (let idx = 0; idx < argv.length; idx += 1) {
    const arg = argv[idx];
    if (arg === "--clean") {
      clean = true;
      continue;
    }
    if (arg === "--target") {
      const value = argv[idx + 1];
      if (!value) {
        throw new Error("--target requires a path");
      }
      targets.push(value);
      idx += 1;
      continue;
    }
    throw new Error(`Unknown argument: ${arg}`);
  }

  return { clean, targets };
}

function resolveTargetDir(target) {
  return path.resolve(process.cwd(), target);
}

async function syncTarget(targetDir) {
  const destination = path.join(targetDir, "skills");
  await fs.rm(destination, { recursive: true, force: true });
  await fs.cp(sourceSkillsDir, destination, { recursive: true });
  return destination;
}

async function cleanTarget(targetDir) {
  const destination = path.join(targetDir, "skills");
  await fs.rm(destination, { recursive: true, force: true });
  return destination;
}

async function main() {
  const { clean, targets } = parseArgs(process.argv.slice(2));
  const resolvedTargets = (targets.length > 0 ? targets : defaultTargets).map(resolveTargetDir);

  const sourceStats = await fs.stat(sourceSkillsDir).catch(() => null);
  if (!sourceStats?.isDirectory()) {
    throw new Error(`Shared skills directory not found: ${sourceSkillsDir}`);
  }

  for (const targetDir of resolvedTargets) {
    const targetStats = await fs.stat(targetDir).catch(() => null);
    if (!targetStats?.isDirectory()) {
      throw new Error(`Target directory not found: ${targetDir}`);
    }

    const destination = clean
      ? await cleanTarget(targetDir)
      : await syncTarget(targetDir);
    const action = clean ? "cleaned" : "synced";
    console.log(`[skills] ${action} ${destination}`);
  }
}

main().catch((error) => {
  console.error(`[skills] ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
