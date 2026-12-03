// Bridges between wlint and Codex Security's native findings document
// ({ documentType: "codex-security.findings", schemaVersion: "1.0", findings: [...] }).
//
// toCodexSecurity(): wlint findings -> native document, so `codex-security scan import` can store
//                    them as a saved scan next to model-based scans (validate / patch / export SARIF).
// normalize():       native document (real scan, mock scan or import) -> { findings: [{ id, ... }] } for compare.mjs.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const CWE = {
  encryption: ['CWE-327'], authentication: ['CWE-1392'], isolation: ['CWE-923'],
  injection: ['CWE-93'], cellular: ['CWE-312'], secrets: ['CWE-532'], privacy: ['CWE-359']
};

const slug = text => text.toLowerCase().replace(/[^a-z0-9._/-]+/g, '-').replace(/^[^a-z0-9]+|-+$/g, '');
const hash = text => crypto.createHash('sha256').update(text).digest('hex');

function listSourceFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listSourceFiles(full));
    else if (/\.(js|mjs|ts|py|sh|json|conf|uci)$/.test(entry.name)) out.push(full);
  }
  return out;
}

// Find the source line that emits a hostapd directive / settings key, e.g. "ieee80211w=" in lib/hostapd.js.
// Rules whose evidence is not a single directive get explicit search strings.
const RULE_NEEDLES = {
  'WL-ENC-01': ["|| 'open'", 'open:'],
  'WL-PSK-01': ['"passphrase"'],
  'WL-PSK-02': ['"passphrase"'],
  'WL-CELL-01': ['"ki"', '"opc"'],
  'WL-CELL-02': ['"simPin"', '"smsControl"']
};

function traceToSource(sourceDir, finding) {
  if (!sourceDir) return null;
  const key = finding.evidence.split('=')[0].replace(/[^A-Za-z0-9_]/g, '');
  const needles = RULE_NEEDLES[finding.rule] || (key ? [`'${key}=`, `\`${key}=`, `"${key}"`, `${key}=`] : []);
  for (const needle of needles) {
    for (const file of listSourceFiles(sourceDir)) {
      const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
      const index = lines.findIndex(line => line.includes(needle));
      if (index >= 0) return { path: path.relative(sourceDir, file).replace(/\\/g, '/'), line: index + 1, code: lines[index].trim() };
    }
  }
  return null;
}

export function toCodexSecurity(findings, { sourceDir } = {}) {
  return {
    documentType: 'codex-security.findings',
    schemaVersion: '1.0',
    scanId: crypto.randomUUID(),
    findings: findings.map(f => {
      const source = traceToSource(sourceDir, f);
      const location = source
        ? { path: source.path, startLine: source.line, endLine: source.line, role: 'sink' }
        : { path: path.basename(f.file), startLine: f.line, endLine: f.line, role: 'sink' };
      const evidenceId = `wlint-${f.rule.toLowerCase()}`;
      return {
        findingId: `csf_${hash(`wlint|${f.id}`).slice(0, 24)}`,
        occurrenceId: `occ_${hash(`wlint|${f.id}|${location.path}|${location.startLine}`).slice(0, 24)}`,
        title: f.title,
        summary: `${f.title}. Generated setting: ${f.evidence}.`,
        ruleId: `wlint.${f.rule.toLowerCase()}`,
        severity: { level: f.severity },
        confidence: { level: 'high', rationale: 'Deterministic rule over the generated configuration.' },
        taxonomy: { category: `wireless-${f.category}`, cwe: CWE[f.category] || [] },
        identity: { anchor: slug(f.id) },
        fingerprints: { algorithm: 'codex-security/v1', primary: `codex-security/v1:sha256:${hash(`wlint|${f.id}`)}` },
        locations: [location],
        codeEvidence: [{
          id: evidenceId, label: 'Setting that produces the weakness', role: 'sink',
          path: location.path, startLine: location.startLine,
          code: source ? source.code : f.evidence,
          explanation: `Generated configuration contains ${f.evidence} (${path.basename(f.file)}:${f.line}).`
        }],
        rootCause: { summary: f.title, evidenceRefs: [evidenceId] },
        remediation: f.fix,
        provenance: { source: 'wlint' },
        validation: { method: 'static-rule', status: 'not_validated', summary: 'Rule match; not exploited.' },
        extensions: { wlint: { rule: f.rule, bss: f.id.split(':')[1], configFile: path.basename(f.file), configLine: f.line } }
      };
    })
  };
}

// Native findings -> normalized. The id prefers the rule plus the first location path, which stays stable
// between a vulnerable and a fixed version even when line numbers move.
export function normalize(document) {
  const findings = (document.findings || []).map(f => {
    const loc = f.locations?.[0] || {};
    // `scan import` rewrites ruleId/anchor and keeps the originals under extensions.import.
    const imported = f.extensions?.import;
    const ruleId = imported?.sourceRuleId || f.ruleId;
    const anchor = imported?.sourceIdentity?.anchor || f.identity?.anchor || '';
    const id = ruleId ? `${ruleId}|${loc.path || ''}|${anchor}` : (f.fingerprints?.primary || f.findingId);
    return {
      id, title: f.title, severity: f.severity?.level || 'unknown',
      category: f.taxonomy?.category || 'unknown', cwe: f.taxonomy?.cwe || [],
      file: loc.path, line: loc.startLine, source: imported?.sourceProvenance?.source || f.provenance?.source || 'codex-security'
    };
  });
  const seen = new Map();
  for (const f of findings) {
    const n = (seen.get(f.id) || 0) + 1;
    seen.set(f.id, n);
    if (n > 1) f.id = `${f.id}#${n}`;
  }
  return { findings };
}

if (process.argv[1]?.endsWith('codex-format.mjs')) {
  const [command, input] = process.argv.slice(2);
  if (command !== 'normalize' || !input) {
    console.error('Usage: node codex-format.mjs normalize findings.json');
    process.exit(2);
  }
  console.log(JSON.stringify(normalize(JSON.parse(fs.readFileSync(input, 'utf8'))), null, 2));
}
