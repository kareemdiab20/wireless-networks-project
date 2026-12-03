import fs from 'node:fs';

const FILE = 'data/settings.json';

export function loadSettings() {
  return JSON.parse(fs.readFileSync(FILE, 'utf8'));
}

export function saveSettings(settings) {
  fs.writeFileSync(FILE, JSON.stringify(settings, null, 2));
}
