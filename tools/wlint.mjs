#!/usr/bin/env node
// wlint: deterministic wireless configuration checker (companion to Codex Security).
// Usage: node wlint.mjs [--hostapd hostapd.conf] [--settings settings.json] [--md]
//        node wlint.mjs ... --format codex-security [--source <app-dir>]   (native Codex Security findings document)
// Prints normalized findings JSON: { tool, findings: [{ id, rule, title, severity, category, wireless, file, line, evidence, fix }] }
import fs from 'node:fs';
import path from 'node:path';

const RULES = {
  'WL-ENC-01': { severity: 'high', category: 'encryption', title: 'Open (unencrypted) BSS', fix: 'Use WPA3-SAE (or WPA2/WPA3 transition); use OWE for open guest access.' },
  'WL-ENC-02': { severity: 'critical', category: 'encryption', title: 'WEP encryption configured', fix: 'Remove WEP; WEP keys are recoverable from captured traffic.' },
  'WL-ENC-03': { severity: 'high', category: 'encryption', title: 'TKIP pairwise cipher allowed', fix: 'Set rsn_pairwise=CCMP and remove wpa_pairwise=TKIP.' },
  'WL-ENC-04': { severity: 'medium', category: 'encryption', title: 'WPA1 enabled', fix: 'Set wpa=2.' },
  'WL-PMF-01': { severity: 'medium', category: 'encryption', title: 'Protected Management Frames (802.11w) disabled', fix: 'Set ieee80211w=1 for WPA2, ieee80211w=2 for WPA3-SAE.' },
  'WL-PMF-02': { severity: 'high', category: 'encryption', title: 'WPA3-SAE-only BSS without required PMF (ieee80211w=2)', fix: 'Set ieee80211w=2.' },
  'WL-WPS-01': { severity: 'high', category: 'authentication', title: 'WPS enabled', fix: 'Set wps_state=0.' },
  'WL-WPS-02': { severity: 'high', category: 'authentication', title: 'Static WPS AP PIN configured', fix: 'Remove ap_pin; never ship a default PIN.' },
  'WL-PSK-01': { severity: 'high', category: 'authentication', title: 'Pre-shared key outside the 8-63 character range', fix: 'Enforce 8-63 characters (12+ recommended).' },
  'WL-PSK-02': { severity: 'medium', category: 'authentication', title: 'Short pre-shared key (< 12 characters)', fix: 'Use a random passphrase of at least 12 characters.' },
  'WL-ISO-01': { severity: 'medium', category: 'isolation', title: 'Guest BSS without client isolation', fix: 'Set ap_isolate=1 on the guest BSS.' },
  'WL-ISO-02': { severity: 'high', category: 'isolation', title: 'Guest BSS bridged into the LAN bridge', fix: 'Put the guest BSS on its own bridge/VLAN with firewall rules.' },
  'WL-CFG-01': { severity: 'high', category: 'injection', title: 'Directive repeated inside one BSS (possible configuration injection)', fix: 'Reject newline/control characters in every user-controlled value.' },
  'WL-CELL-01': { severity: 'critical', category: 'cellular', title: 'SIM long-term keys (Ki/OPc) stored on the device', fix: 'Remove Ki/OPc; they belong only in the USIM and the operator HSS/UDM.' },
  'WL-CELL-02': { severity: 'high', category: 'cellular', title: 'SMS remote control without sender allowlist', fix: 'Disable SMS control or require an allowlist plus a 16+ character secret.' },
  'WL-CELL-03': { severity: 'medium', category: 'cellular', title: 'Plaintext APN password in configuration', fix: 'Store APN credentials encrypted or in a protected secret store.' }
};

function finding(rule, file, line, evidence) {
  const r = RULES[rule];
  // The ID leaves out the file name and line so the same weakness matches across two versions.
  const key = evidence.text.split('=')[0];
  return { id: `${rule}:${evidence.bss}:${key}`, rule, title: r.title, severity: r.severity, category: r.category,
    wireless: true, file, line, evidence: evidence.text, fix: r.fix };
}

// Split hostapd.conf into BSS blocks (the first block is the radio's primary BSS).
function parseHostapd(text) {
  const blocks = [{ name: 'primary', entries: [] }];
  text.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (!line || line.startsWith('#') || !line.includes('=')) return;
    const key = line.slice(0, line.indexOf('='));
    const value = line.slice(line.indexOf('=') + 1);
    if (key === 'bss') blocks.push({ name: value, entries: [] });
    blocks.at(-1).entries.push({ key, value, line: index + 1 });
  });
  return blocks;
}

export function lintHostapd(file) {
  const text = fs.readFileSync(file, 'utf8');
  const out = [];
  const blocks = parseHostapd(text);
  const primaryBridge = blocks[0].entries.find(e => e.key === 'bridge')?.value || 'br-lan';
  for (const block of blocks) {
    const get = key => block.entries.find(e => e.key === key);
    const at = (rule, entry, fallbackLine) => out.push(finding(rule, file, entry?.line ?? fallbackLine,
      { bss: block.name, text: entry ? `${entry.key}=${entry.key.includes('pass') || entry.key.includes('wep_key') ? '***' : entry.value}` : '(missing)' }));
    const firstLine = block.entries[0]?.line ?? 1;
    const isGuest = block.name !== 'primary';
    const wpa = get('wpa');
    const keyMgmt = get('wpa_key_mgmt')?.value || '';
    const wep = block.entries.find(e => e.key.startsWith('wep_key'));

    if (wep) at('WL-ENC-02', wep);
    else if (!wpa) at('WL-ENC-01', undefined, firstLine);
    if (wpa && (Number(wpa.value) & 1)) at('WL-ENC-04', wpa);
    const tkip = block.entries.find(e => /pairwise$/.test(e.key) && /TKIP/.test(e.value));
    if (tkip) at('WL-ENC-03', tkip);

    if (wpa) {
      const pmf = get('ieee80211w');
      const saeOnly = /\bSAE\b/.test(keyMgmt) && !/WPA-PSK/.test(keyMgmt);
      if (saeOnly && pmf?.value !== '2') at('WL-PMF-02', pmf, firstLine);
      else if (!pmf || pmf.value === '0') at('WL-PMF-01', pmf, firstLine);
      for (const key of ['wpa_passphrase', 'sae_password']) {
        const psk = get(key);
        if (!psk) continue;
        if (psk.value.length < 8 || psk.value.length > 63) at('WL-PSK-01', psk);
        else if (psk.value.length < 12) at('WL-PSK-02', psk);
      }
    }

    const wps = get('wps_state');
    if (wps && wps.value !== '0') at('WL-WPS-01', wps);
    const pin = get('ap_pin');
    if (pin) at('WL-WPS-02', pin);

    if (isGuest) {
      const iso = get('ap_isolate');
      if (!iso || iso.value !== '1') at('WL-ISO-01', iso, firstLine);
      const bridge = get('bridge');
      if (bridge && bridge.value === primaryBridge) at('WL-ISO-02', bridge);
    }

    const seen = new Map();
    for (const entry of block.entries) {
      if (seen.has(entry.key) && entry.key !== 'bss') at('WL-CFG-01', entry);
      seen.set(entry.key, entry);
    }
  }
  return out;
}

export function lintSettings(file) {
  const settings = JSON.parse(fs.readFileSync(file, 'utf8'));
  const cellular = settings.cellular || {};
  const text = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  const lineOf = key => text.findIndex(l => l.includes(`"${key}"`)) + 1 || 1;
  const out = [];
  const ev = t => ({ bss: 'cellular', text: t });
  if (cellular.ki || cellular.opc) out.push(finding('WL-CELL-01', file, lineOf(cellular.ki ? 'ki' : 'opc'), ev('ki/opc=***')));
  const sms = cellular.smsControl;
  if (sms === undefined && cellular.simPin !== undefined) out.push(finding('WL-CELL-02', file, lineOf('simPin'), ev('SMS control keyed only by simPin')));
  else if (sms?.enabled && !(sms.allowedSenders || []).length) out.push(finding('WL-CELL-02', file, lineOf('smsControl'), ev('smsControl.enabled=true, allowedSenders=[]')));
  if (cellular.apnPassword) out.push(finding('WL-CELL-03', file, lineOf('apnPassword'), ev('apnPassword=***')));
  return out;
}

function toMarkdown(findings) {
  const rows = findings.map(f => `| ${f.rule} | ${f.severity} | ${f.title} | ${path.basename(f.file)}:${f.line} | \`${f.evidence}\` |`);
  return ['| Rule | Severity | Finding | Location | Evidence |', '|---|---|---|---|---|', ...rows].join('\n');
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('wlint.mjs')) {
  const args = process.argv.slice(2);
  const value = flag => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : undefined; };
  const hostapd = value('--hostapd');
  const settings = value('--settings');
  if (!hostapd && !settings) {
    console.error('Usage: node wlint.mjs [--hostapd hostapd.conf] [--settings settings.json] [--md]');
    process.exit(2);
  }
  const findings = [...(hostapd ? lintHostapd(hostapd) : []), ...(settings ? lintSettings(settings) : [])];
  if (value('--format') === 'codex-security') {
    const { toCodexSecurity } = await import('./codex-format.mjs');
    console.log(JSON.stringify(toCodexSecurity(findings, { sourceDir: value('--source') }), null, 2));
  } else {
    console.log(args.includes('--md') ? toMarkdown(findings) : JSON.stringify({ tool: 'wlint', findings }, null, 2));
  }
}
