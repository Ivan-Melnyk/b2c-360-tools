#!/usr/bin/env node
/*
 * PreToolUse guard for `git commit` (invoked via .claude/settings.json).
 *
 * Encodes CLAUDE.md's two least-forgiving rules directly into the harness so an
 * accidental commit can't slip through on memory alone:
 *
 *   1. No AI / co-author attribution in commit messages
 *      (no "Claude", "Anthropic", "Co-Authored-By: Claude...", "Generated with Claude").
 *   2. No secrets in staged content
 *      (private-key blocks, cloud access keys, dw.json-shaped SFCC credentials,
 *       and staging of credential files like dw.json / .env).
 *
 * The hook only sees commands Claude Code runs through its Bash tool, so a human
 * committing in their own terminal is unaffected. On a false positive, disable or
 * edit this hook via `/hooks`.
 *
 * Reads the PreToolUse payload on stdin, always exits 0, and carries the verdict
 * in the JSON it prints (permissionDecision: "deny" to block).
 */

function emit(decision, reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: decision, // "allow" lets the normal permission flow continue
        permissionDecisionReason: reason,
      },
    }),
  );
  process.exit(0);
}

const allow = () => emit("allow", "commit-guard: no issues found");

function readStdin() {
  return new Promise((resolve) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (c) => (data += c));
    process.stdin.on("end", () => resolve(data));
    process.stdin.on("error", () => resolve(data));
  });
}

const { execSync } = await import("node:child_process");

let input = {};
try {
  input = JSON.parse((await readStdin()) || "{}");
} catch {
  /* malformed payload — don't block on it */
}

const command = input?.tool_input?.command ?? "";

// Only inspect actual `git commit` invocations.
if (!/\bgit\b[\s\S]*\bcommit\b/.test(command)) allow();
// `git commit --help` / `-h` is harmless.
if (/\bcommit\b[\s\S]*(--help|-h)\b/.test(command)) allow();

const problems = [];

/* ---- 1. AI attribution in the commit message ------------------------------ */
// Checked against the command string, which is where `-m "..."` messages live.
// (Staged file *content* is intentionally not scanned for this — the repo's own
// docs discuss the rule and legitimately contain the words.)
const attributionPatterns = [
  /Co-?Authored-?By:\s*Claude/i,
  /Co-?Authored-?By:[^\n]*anthropic/i,
  /Generated with \[?Claude/i,
  /🤖 Generated with/,
  /\bClaude Code\b/i,
  /\bAnthropic\b/i,
];
for (const p of attributionPatterns) {
  if (p.test(command)) {
    problems.push(`commit message appears to contain AI attribution (matched ${p}). CLAUDE.md forbids any Claude/Anthropic/Co-Authored-By mention in commits.`);
    break;
  }
}

/* ---- 2. Secrets in staged content ---------------------------------------- */
function git(args) {
  try {
    return execSync(`git ${args}`, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return "";
  }
}

// 2a. Credential files being committed.
const stagedFiles = git("diff --cached --name-only").split("\n").map((s) => s.trim()).filter(Boolean);
for (const f of stagedFiles) {
  const base = f.split("/").pop();
  if (base === "dw.json" || base === ".env" || (/^\.env\./.test(base) && base !== ".env.example")) {
    problems.push(`staging credential file "${f}" — this must never be committed (CLAUDE.md secrets rule; it belongs in .gitignore).`);
  }
}

// 2b. Secret-shaped content in added lines.
// Always scan the staged diff; if the command also stages files itself
// (`git add ...`, `git commit -a`), scan the working-tree diff too.
const stagesInline = /\bgit\s+add\b/.test(command) || /\bcommit\b[\s\S]*\s-\w*a/.test(command);
const addedLines = (git("diff --cached --unified=0 --no-color") + (stagesInline ? "\n" + git("diff --unified=0 --no-color") : ""))
  .split("\n")
  .filter((l) => l.startsWith("+") && !l.startsWith("+++"))
  .map((l) => l.slice(1));

const secretPatterns = [
  [/-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/, "private key block"],
  [/\bAKIA[0-9A-Z]{16}\b/, "AWS access key id"],
  [/\bASIA[0-9A-Z]{16}\b/, "AWS temporary access key id"],
  [/"client[_-]?secret"\s*:\s*"[^"]+"/i, "dw.json-shaped client-secret"],
  [/"password"\s*:\s*"[^"]{3,}"/i, "dw.json-shaped password value"],
  [/\bclient[_-]?secret\s*[:=]\s*['"]?[A-Za-z0-9._~+/-]{12,}/i, "client secret assignment"],
  [/\bxox[baprs]-[A-Za-z0-9-]{10,}/, "Slack token"],
  [/\bghp_[A-Za-z0-9]{30,}/, "GitHub personal access token"],
  [/-----BEGIN OPENSSH PRIVATE KEY-----/, "SSH private key"],
];
for (const line of addedLines) {
  for (const [p, label] of secretPatterns) {
    if (p.test(line)) {
      problems.push(`staged diff contains what looks like a ${label}. CLAUDE.md: never commit secrets — this repo is public.`);
      break;
    }
  }
}

if (problems.length) {
  emit(
    "deny",
    "commit-guard blocked this commit:\n- " +
      [...new Set(problems)].join("\n- ") +
      "\n\nIf this is a false positive, fix the message/diff, or disable this hook via /hooks.",
  );
}

allow();
