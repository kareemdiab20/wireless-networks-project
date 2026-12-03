# Wireless Security Pack for Codex Security

Course project, Wireless Networks (Dr. Jehad Hamamreh), An-Najah National University. Author: Kareem Diab.

[OpenAI Codex Security](https://github.com/openai/codex-security) is an AI code-security reviewer (CLI + TypeScript SDK):
it builds a threat model of a repository, finds vulnerabilities, validates them and proposes patches. It is a general tool.
It has no built-in knowledge of radio-layer settings such as WPA modes, 802.11w, WPS, guest isolation or SIM keys.

This project adds that wireless knowledge and evaluates it on a small access-point manager written for the study.

## What was added

| Part | File(s) | Role |
|---|---|---|
| Wireless scan instructions | `wireless-pack/scan-instructions.md` | Ten wireless review rules appended to Codex Security's scan prompt (`scan.instructions_file`) |
| Wireless knowledge base | `wireless-pack/knowledge-base/` | Secure values for hostapd and 3GPP credentials, loaded as scan context (`scan.knowledge_base`) |
| Project config | `wireless-pack/codex-security.yaml` | Loads the two parts above with one `-c` flag |
| `wlint` | `tools/wlint.mjs` | Deterministic checker for generated `hostapd.conf` and cellular settings (16 rules, no AI) |
| Import bridge | `tools/codex-format.mjs` | Writes wlint alerts as a native `codex-security.findings` document so Codex Security's existing `scan import` can store them, and normalizes any Codex Security findings file. Each alert gets a likely source location: the first line in the app that contains the setting's text. This is a hint for review, not proof of the cause. |
| Compare | `tools/compare.mjs` | Resolved / persistent / introduced findings between two versions |

## Testbed

`testbed/v1` is **WiFiAdmin**, a Node.js console that writes `hostapd.conf` for an access point with a guest network and
manages an LTE uplink (APN, SIM, SMS remote control). It contains 14 known weaknesses (`evaluation/ground-truth.json`).
`testbed/v2` is the fixed version.

## Results (reproduce with `npm run evaluate`)

Results from the rule checker and the runtime check:

- **wlint**: 11 alerts on v1 (1 critical, 6 high, 4 medium). The 11 alerts cover 8 of the 14 seeded weaknesses (all radio and cellular configuration). On v2 the same 16 rules raise no alert, which means these rules found nothing; it does not prove v2 has no other weakness.
- **Runtime check**: 10 of the 14 weaknesses were exercised over HTTP. All 10 succeed on v1 and are blocked on v2.
- **Codex Security integration**: the wlint alerts import into Codex Security as a saved scan and export to SARIF (no model call needed).

AI scanner:

- **Codex Security model scans** were refused by OpenAI's cyber-safety safeguard for this account, on both v1 and v2.
  The project therefore does not show that the pack improves the AI scanner's accuracy.
  See `results/codex-security/model-scan-attempts.md`. The commands to finish that part are listed there.

## Run

Requires Node.js 22.13+.

```
npm test                 # 8 unit tests
npm run evaluate         # regenerates everything in results/
npm run wlint:v1         # wlint table for v1
npx @openai/codex-security scan import results/codex-security/wlint-v1.findings.json   # import into Codex Security
npx @openai/codex-security scan testbed/v1 -c wireless-pack/codex-security.yaml        # model scan with the pack (needs access)
```

The testbed never touches real radio hardware: `hostapd_cli` calls simply fail on a PC. The runtime check uses
random localhost ports and sends no shell-injection payloads.

## Layout

```
wireless-pack/   scan instructions, knowledge base, codex-security.yaml
tools/           wlint, codex-format (import bridge), compare, tests
testbed/v1, v2   vulnerable and fixed WiFiAdmin
evaluation/      ground truth, config generation, runtime check, evaluate.mjs
results/         all generated results
paper/           IEEE article: article.tex (LaTeX + TikZ/pgfplots figures) and the compiled article.pdf
slides/          presentation
```
