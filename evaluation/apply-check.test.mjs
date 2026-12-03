import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const v2 = path.resolve(process.env.WIFIADMIN_V2 || 'testbed/v2');
const { applyConfig } = await import(pathToFileURL(path.join(v2, 'lib/apply.js')));

test('v2 rejects shell metacharacters in the interface name', async () => {
  for (const iface of ['wlan0; reboot', 'wlan0 && id', '$(id)', 'wlan0\nreboot']) {
    await assert.rejects(applyConfig(iface), /invalid interface name/);
  }
});
