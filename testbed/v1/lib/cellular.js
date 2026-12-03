// LTE uplink management: APN profile, SIM credentials and SMS remote control.
import { exec } from 'node:child_process';
import { loadSettings, saveSettings } from './store.js';
import { log } from './log.js';

export function getCellular() {
  return loadSettings().cellular;
}

export function updateCellular(update) {
  const settings = loadSettings();
  settings.cellular = { ...settings.cellular, ...update };
  saveSettings(settings);
  return settings.cellular;
}

const SMS_COMMANDS = {
  REBOOT: () => 'reboot',
  WIFI_OFF: () => 'ifconfig wlan0 down',
  STATUS: () => 'uptime'
};

export async function handleSms(from, text) {
  const settings = loadSettings();
  log(`sms from ${from}: ${text}`);
  const [keyword, pin] = String(text).trim().split(/\s+/);
  if (!(keyword in SMS_COMMANDS)) return { ignored: true };
  if (pin !== settings.cellular.simPin) return { ignored: true };
  exec(SMS_COMMANDS[keyword]());
  return { executed: keyword };
}
