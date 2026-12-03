#!/usr/bin/env node
// compare: before/after comparison of normalized security findings.
// Usage: node compare.mjs before.json after.json [--md]
// Each input is { findings: [{ id, title, severity?, category?, ... }] } as produced by wlint.mjs or normalize.mjs.
// Findings are matched by their stable id. "resolved" means the id is absent from the after-scan;
// it still needs manual confirmation, because scan coverage can change between runs.
import fs from 'node:fs';

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'informational', 'unknown'];

export function load(path) {
  const { findings } = JSON.parse(fs.readFileSync(path, 'utf8'));
  if (!Array.isArray(findings)) throw new Error(`${path}: expected a findings array`);
  const entries = new Map();
  for (const finding of findings) {
    if (typeof finding?.id !== 'string' || !finding.id.trim()) throw new Error(`${path}: finding without id`);
    if (entries.has(finding.id)) throw new Error(`${path}: duplicate id ${finding.id}`);
    entries.set(finding.id, finding);
  }
  return entries;
}

export function compare(before, after) {
  const bySeverity = list => Object.fromEntries(SEVERITY_ORDER
    .map(s => [s, list.filter(f => (f.severity || 'unknown') === s).length]).filter(([, n]) => n));
  const persistent = [...after.values()].filter(f => before.has(f.id));
  const resolved = [...before.values()].filter(f => !after.has(f.id));
  const introduced = [...after.values()].filter(f => !before.has(f.id));
  return {
    summary: {
      before: before.size, after: after.size,
      persistent: persistent.length, resolved: resolved.length, introduced: introduced.length,
      beforeBySeverity: bySeverity([...before.values()]), afterBySeverity: bySeverity([...after.values()])
    },
    persistent, resolved, introduced
  };
}

function toMarkdown(report) {
  const s = report.summary;
  const rows = (label, list) => list.map(f => `| ${label} | ${f.severity || '-'} | ${f.id} | ${f.title} |`);
  return [
    `Before: ${s.before} findings, after: ${s.after}. Resolved ${s.resolved}, persistent ${s.persistent}, introduced ${s.introduced}.`,
    '',
    '| Status | Severity | ID | Finding |', '|---|---|---|---|',
    ...rows('resolved', report.resolved), ...rows('persistent', report.persistent), ...rows('introduced', report.introduced)
  ].join('\n');
}

if (process.argv[1]?.endsWith('compare.mjs')) {
  try {
    const files = process.argv.slice(2).filter(a => !a.startsWith('--'));
    if (files.length !== 2) throw new Error('Usage: node compare.mjs before.json after.json [--md]');
    const report = compare(load(files[0]), load(files[1]));
    console.log(process.argv.includes('--md') ? toMarkdown(report) : JSON.stringify(report, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
