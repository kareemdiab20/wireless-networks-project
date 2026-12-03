// Generates hostapd.conf for the main and guest networks.
// Only CCMP-based modes are offered, and Protected Management Frames are always on.

const SECURITY_MODES = {
  'wpa2-aes': { pmf: 1, lines: ['wpa=2', 'wpa_key_mgmt=WPA-PSK WPA-PSK-SHA256', 'rsn_pairwise=CCMP', 'wpa_passphrase={passphrase}'] },
  'wpa3-transition': { pmf: 1, lines: ['wpa=2', 'wpa_key_mgmt=WPA-PSK SAE', 'rsn_pairwise=CCMP', 'wpa_passphrase={passphrase}', 'sae_password={passphrase}'] },
  'wpa3-sae': { pmf: 2, lines: ['wpa=2', 'wpa_key_mgmt=SAE', 'rsn_pairwise=CCMP', 'sae_password={passphrase}'] }
};

const IFACE_PATTERN = /^[a-z][a-z0-9]{1,14}$/;
const SAFE_TEXT = /^[^\x00-\x1f\x7f]+$/;

function checkPassphrase(passphrase, label) {
  if (typeof passphrase !== 'string' || !SAFE_TEXT.test(passphrase)) return `${label} contains invalid characters`;
  if (passphrase.length < 12 || passphrase.length > 63) return `${label} must be 12-63 characters`;
  if (new Set(passphrase).size < 6) return `${label} is too weak`;
  return null;
}

export function validateWifi(wifi) {
  if (!IFACE_PATTERN.test(wifi.iface || '')) return 'invalid interface name';
  if (typeof wifi.ssid !== 'string' || !SAFE_TEXT.test(wifi.ssid) || wifi.ssid.length > 32) return 'SSID must be 1-32 printable characters';
  if (!(wifi.security in SECURITY_MODES)) return 'security must be wpa2-aes, wpa3-transition or wpa3-sae';
  if (!Number.isInteger(wifi.channel) || wifi.channel < 1 || wifi.channel > 165) return 'invalid channel';
  if (!/^[A-Z]{2}$/.test(wifi.country || '')) return 'invalid country code';
  const problem = checkPassphrase(wifi.passphrase, 'passphrase');
  if (problem) return problem;
  if (wifi.guest?.enabled) {
    if (typeof wifi.guest.ssid !== 'string' || !SAFE_TEXT.test(wifi.guest.ssid) || wifi.guest.ssid.length > 32) return 'invalid guest SSID';
    if (!(wifi.guest.security in SECURITY_MODES)) return 'guest network must use WPA2/WPA3';
    const guestProblem = checkPassphrase(wifi.guest.passphrase, 'guest passphrase');
    if (guestProblem) return guestProblem;
  }
  return null;
}

function securityLines(mode, passphrase) {
  const { pmf, lines } = SECURITY_MODES[mode];
  return [`ieee80211w=${pmf}`, ...lines.map(line => line.replace('{passphrase}', passphrase))];
}

// Call only after validateWifi() returned null.
export function buildHostapdConfig(wifi) {
  const lines = [
    `interface=${wifi.iface}`,
    'driver=nl80211',
    `ssid=${wifi.ssid}`,
    `hw_mode=${wifi.channel > 14 ? 'a' : 'g'}`,
    `channel=${wifi.channel}`,
    `country_code=${wifi.country}`,
    'wps_state=0',
    'ctrl_interface=/var/run/hostapd',
    'ctrl_interface_group=0',
    ...securityLines(wifi.security, wifi.passphrase)
  ];

  if (wifi.guest?.enabled) {
    lines.push(
      '',
      `bss=${wifi.iface}_guest`,
      `ssid=${wifi.guest.ssid}`,
      'ap_isolate=1',
      'bridge=br-guest',
      ...securityLines(wifi.guest.security, wifi.guest.passphrase)
    );
  }
  return lines.join('\n') + '\n';
}
