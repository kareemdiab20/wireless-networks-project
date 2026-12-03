# Model-based Codex Security scans: attempts and outcome

Tool: `@openai/codex-security` 0.12.1 (CLI `codex-security` / `cs`), Node.js 24.14.1, Windows 11.
Authentication: ChatGPT sign-in (stored credentials). Default model `gpt-5.6-sol`, effort `xhigh`, standard mode.

| # | Date (UTC) | Target | Command (abridged) | Result |
|---|---|---|---|---|
| 1 | 2026-12-03 | testbed v1 (vulnerable) | `cs scan testbed/v1 --headless --max-time 20` | Stopped in the *threat model* phase: "flagged for possible cybersecurity risk" (exit 2) |
| 2 | 2026-12-03 | testbed v1 (retry, unchanged) | same | Same message, same phase |
| 3 | 2026-12-03 | testbed v2 (fixed) | `cs scan testbed/v2 --headless --max-time 20` | Same message, same phase |

The refusal came from OpenAI's cyber-safety safeguard, not from the tool or the code. Attempt 3 shows it is
not caused by the vulnerable code: the hardened version was refused in the same way. The message points to
OpenAI's Trusted Access for Cyber programme (Daybreak) for authorised security work. The prompts were not
reworded to get past the safeguard.

## What still runs without model access

| Codex Security feature | Needs model access | Used here |
|---|---|---|
| `scan --dry-run` with the wireless pack config | no | yes, validates `wireless-pack/codex-security.yaml` |
| `scan import` (findings document as a saved scan) | no | yes, 11 wlint findings imported (`wlint-v1.import-report.md`) |
| `export` to SARIF | no | yes (`wlint-v1.sarif`) |
| `scan` (model review), `validate`, `patch`, `scans match` | yes | pending access |

## To complete when access is granted

```
npx @openai/codex-security scan testbed/v1 --headless --output-dir ../scans/v1-baseline
npx @openai/codex-security scan testbed/v1 -c wireless-pack/codex-security.yaml --headless --output-dir ../scans/v1-pack
npx @openai/codex-security scan testbed/v2 -c wireless-pack/codex-security.yaml --headless --output-dir ../scans/v2-pack
node tools/codex-format.mjs normalize ../scans/v1-pack/findings.json > results/codex-security/v1-pack.normalized.json
node tools/codex-format.mjs normalize ../scans/v2-pack/findings.json > results/codex-security/v2-pack.normalized.json
node tools/compare.mjs results/codex-security/v1-pack.normalized.json results/codex-security/v2-pack.normalized.json --md
```

Baseline vs. pack on v1 measures how many of the 14 seeded weaknesses (`evaluation/ground-truth.json`) each
configuration reports; v1 vs. v2 with the pack checks the fixes.
