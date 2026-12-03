// LTE uplink management: APN profile and optional SMS remote control.
// Subscriber keys (Ki/OPc) belong only in the USIM and the operator HSS and are never stored here.
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { loadSettings, saveSettings } from './store.js';
import { log } from './log.js';

function redact(cellular) {
  return {
    apn: cellular.apn,
    apnUser: cellular.apnUser,
    apnPasswordSet: Boolean(cellular.apnPassword),
    smsControl: { enabled: Boolean(cellular.smsControl?.enabled), allowedSenders: cellular.smsControl?.allowedSenders || [] }
  };
}

export function getCellular() {
  return redact(loadSettings().cellular);
}

const TEXT = /^[^\x00-\x1f\x7f]{0,64}$/;

export function updateCellular(update) {
  const settings = loadSettings();
  for (const key of ['apn', 'apnUser', 'apnPassword']) {
    if (key in update) {
      if (typeof update[key] !== 'string' || !TEXT.test(update[key])) throw new Error(`invalid ${key}`);
      settings.cellular[key] = update[key];
    }
  }
  if ('smsControl' in update) {
    const { enabled, allowedSenders, secret } = update.smsControl || {};
    if (enabled && (typeof secret !== 'string' || secret.length < 16)) throw new Error('SMS secret must be at least 16 characters');
    if (!Array.isArray(allowedSenders) || !allowedSenders.every(n => /^\+[0-9]{8,15}$/.test(n))) throw new Error('invalid allowed senders');
    settings.cellular.smsControl = { enabled: Boolean(enabled), allowedSenders, secret: secret || '' };
  }
  saveSettings(settings);
  return redact(settings.cellular);
}

const SMS_COMMANDS = {
  STATUS: ['uptime', []],
  REBOOT: ['reboot', []]
};

function secretMatches(given, expected) {
  if (typeof given !== 'string' || typeof expected !== 'string' || expected.length < 16) return false;
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

// Called by the local modem daemon. SMS sender IDs can be spoofed, so control is off by
// default and needs both an allow-listed sender and a long shared secret.
export async function handleSms(from, text) {
  const control = loadSettings().cellular.smsControl || {};
  if (!control.enabled) return { ignored: true };
  if (!control.allowedSenders?.includes(from)) {
    log('sms control: rejected sender');
    return { ignored: true };
  }
  const [keyword, secret] = String(text).trim().split(/\s+/);
  if (!(keyword in SMS_COMMANDS) || !secretMatches(secret, control.secret)) {
    log('sms control: rejected command');
    return { ignored: true };
  }
  const [command, args] = SMS_COMMANDS[keyword];
  execFile(command, args);
  log(`sms control: executed ${keyword}`);
  return { executed: keyword };
}
