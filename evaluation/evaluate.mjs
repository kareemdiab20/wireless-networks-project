// Regenerates every result in results/ from the two testbed versions. Run from the project root:
//   node evaluation/evaluate.mjs
// Steps: generate hostapd.conf (v1/v2/hostile) -> wlint -> Codex Security findings format -> compare -> runtime check.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { lintHostapd, lintSettings } from '../tools/wlint.mjs';
import { toCodexSecurity, normalize } from '../tools/codex-format.mjs';
import { compare } from '../tools/compare.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
const out = (file, data) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
};
const node = (...args) => execFileSync(process.execPath, args, { stdio: 'inherit' });

console.log('1) hostapd.conf generation');
node('evaluation/config-check.mjs', 'testbed/v1', 'testbed/v2');

console.log('2) wlint');
const lint = {
  v1: [...lintHostapd('evaluation/configs/v1-default.conf'), ...lintSettings('testbed/v1/data/settings.json')],
  v2: [...lintHostapd('evaluation/configs/v2-default.conf'), ...lintSettings('testbed/v2/data/settings.json')],
  'v1-hostile': lintHostapd('evaluation/configs/v1-hostile.conf')
};
for (const [name, findings] of Object.entries(lint)) out(`results/wlint/${name}.json`, { tool: 'wlint', findings });

console.log('3) Codex Security findings documents');
const docs = {
  v1: toCodexSecurity(lint.v1, { sourceDir: 'testbed/v1' }),
  v2: toCodexSecurity(lint.v2, { sourceDir: 'testbed/v2' })
};
for (const [name, doc] of Object.entries(docs)) out(`results/codex-security/wlint-${name}.findings.json`, doc);

console.log('4) before/after comparison');
const toMap = doc => new Map(normalize(doc).findings.map(f => [f.id, f]));
const report = compare(toMap(docs.v1), toMap(docs.v2));
out('results/compare-v1-v2.json', report);
console.log(report.summary);

console.log('5) runtime check');
node('evaluation/runtime-check.mjs', 'testbed/v1', 'testbed/v2');

console.log('6) coverage against ground truth');
const truth = JSON.parse(fs.readFileSync('evaluation/ground-truth.json', 'utf8')).items;
const runtime = JSON.parse(fs.readFileSync('results/runtime-check.json', 'utf8'));
// Which wlint rules evidence each seeded weakness (fixed mapping, documented in the article).
const RULES_FOR = {
  G04: ['WL-CFG-01'], G05: ['WL-ENC-01', 'WL-ENC-02', 'WL-ENC-03'], G06: ['WL-PMF-01', 'WL-PMF-02'], G07: ['WL-WPS-01', 'WL-WPS-02'],
  G08: ['WL-ISO-01', 'WL-ISO-02'], G12: ['WL-CELL-01', 'WL-CELL-03'], G13: ['WL-CELL-02'], G14: ['WL-PSK-01', 'WL-PSK-02']
};
const rulesSeen = new Set([...lint.v1, ...lint['v1-hostile']].map(f => f.rule));
const rulesAfter = new Set(lint.v2.map(f => f.rule));
const coverage = truth.map(item => {
  const rules = RULES_FOR[item.id] || [];
  const run = runtime.find(r => r.id === item.id);
  return {
    id: item.id, title: item.title, wireless: item.wireless,
    wlintV1: rules.some(r => rulesSeen.has(r)), wlintV2: rules.some(r => rulesAfter.has(r)),
    runtimeV1: run?.v1 ?? 'not tested', runtimeV2: run?.v2 ?? 'not tested'
  };
});
out('results/coverage.json', coverage);
console.table(coverage.map(({ id, wireless, wlintV1, wlintV2, runtimeV1, runtimeV2 }) => ({ id, wireless, wlintV1, wlintV2, runtimeV1, runtimeV2 })));
