// Run: node --test tools/test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { lintHostapd, lintSettings } from '../wlint.mjs';
import { compare, load } from '../compare.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wlint-'));
const write = (name, text) => { const file = path.join(tmp, name); fs.writeFileSync(file, text); return file; };
const rules = findings => findings.map(f => f.rule).sort();

test('flags WEP, WPS PIN and injected duplicate directives', () => {
  const file = write('bad.conf', 'interface=wlan0\nssid=Lab\nwps_state=2\nwps_state=2\nap_pin=12345670\nwep_key0="abc"\n');
  assert.deepEqual(rules(lintHostapd(file)), ['WL-CFG-01', 'WL-ENC-02', 'WL-WPS-01', 'WL-WPS-02']);
});

test('WPA3-SAE needs ieee80211w=2, guest BSS needs isolation and its own bridge', () => {
  const file = write('sae.conf', 'interface=wlan0\nbridge=br-lan\nssid=Lab\nwpa=2\nwpa_key_mgmt=SAE\nrsn_pairwise=CCMP\nieee80211w=1\nsae_password=Correct-Horse-9!\n\nbss=wlan0_guest\nssid=G\nbridge=br-lan\nwpa=2\nwpa_key_mgmt=SAE\nrsn_pairwise=CCMP\nieee80211w=2\nsae_password=Another-Long-9!\n');
  assert.deepEqual(rules(lintHostapd(file)), ['WL-ISO-01', 'WL-ISO-02', 'WL-PMF-02']);
});

test('hardened WPA3 configuration has no findings', () => {
  const file = write('good.conf', 'interface=wlan0\nssid=Lab\nwps_state=0\nieee80211w=2\nwpa=2\nwpa_key_mgmt=SAE\nrsn_pairwise=CCMP\nsae_password=Correct-Horse-9!\n');
  assert.deepEqual(lintHostapd(file), []);
});

test('cellular settings: Ki/OPc, SMS control without allowlist, APN password', () => {
  const file = write('s.json', JSON.stringify({ cellular: { ki: 'x', apnPassword: 'p', smsControl: { enabled: true, allowedSenders: [] } } }, null, 2));
  assert.deepEqual(rules(lintSettings(file)), ['WL-CELL-01', 'WL-CELL-02', 'WL-CELL-03']);
});

test('compare classifies resolved, persistent and introduced findings', () => {
  const before = write('b.json', JSON.stringify({ findings: [{ id: 'A' }, { id: 'B' }] }));
  const after = write('a.json', JSON.stringify({ findings: [{ id: 'B' }, { id: 'C' }] }));
  const report = compare(load(before), load(after));
  assert.deepEqual([report.resolved, report.persistent, report.introduced].map(l => l.map(f => f.id)), [['A'], ['B'], ['C']]);
});

test('compare rejects duplicate ids', () => {
  const dup = write('d.json', JSON.stringify({ findings: [{ id: 'A' }, { id: 'A' }] }));
  assert.throws(() => load(dup), /duplicate id A/);
});

test('codex-security export has the schema-required fields and survives normalize', async () => {
  const { toCodexSecurity, normalize } = await import('../codex-format.mjs');
  const file = write('pmf.conf', 'interface=wlan0\nssid=Lab\nwpa=2\nwpa_key_mgmt=WPA-PSK\nrsn_pairwise=CCMP\nieee80211w=0\nwpa_passphrase=Correct-Horse-9!\n');
  const doc = toCodexSecurity(lintHostapd(file));
  assert.equal(doc.documentType, 'codex-security.findings');
  const required = ['findingId', 'occurrenceId', 'ruleId', 'identity', 'fingerprints', 'title', 'summary', 'severity', 'confidence', 'taxonomy', 'locations', 'remediation', 'provenance'];
  for (const f of doc.findings) for (const key of required) assert.ok(key in f, `missing ${key}`);
  assert.match(doc.findings[0].ruleId, /^[a-z0-9][a-z0-9._/-]*$/);
  assert.match(doc.findings[0].fingerprints.primary, /^codex-security\/v1:sha256:[a-f0-9]{64}$/);
  assert.equal(normalize(doc).findings[0].id, 'wlint.wl-pmf-01|pmf.conf|wl-pmf-01-primary-ieee80211w');
});
