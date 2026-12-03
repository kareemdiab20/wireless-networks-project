// Generates hostapd.conf for the main and guest networks.

const SECURITY_MODES = {
  open: [],
  wep: ['wep_default_key=0', 'wep_key0="{passphrase}"'],
  'wpa2-tkip': ['wpa=2', 'wpa_key_mgmt=WPA-PSK', 'wpa_pairwise=TKIP', 'wpa_passphrase={passphrase}'],
  'wpa2-aes': ['wpa=2', 'wpa_key_mgmt=WPA-PSK', 'rsn_pairwise=CCMP', 'wpa_passphrase={passphrase}'],
  'wpa3-sae': ['wpa=2', 'wpa_key_mgmt=SAE', 'rsn_pairwise=CCMP', 'sae_password={passphrase}']
};

export function validateWifi(wifi) {
  if (!wifi.ssid || wifi.ssid.length > 32) return 'SSID must be 1-32 characters';
  if (!(wifi.security in SECURITY_MODES)) return 'unknown security mode';
  if (wifi.channel < 1 || wifi.channel > 165) return 'invalid channel';
  return null;
}

export function buildHostapdConfig(wifi) {
  const lines = [
    `interface=${wifi.iface}`,
    'driver=nl80211',
    `ssid=${wifi.ssid}`,
    `hw_mode=${wifi.channel > 14 ? 'a' : 'g'}`,
    `channel=${wifi.channel}`,
    `country_code=${wifi.country || 'PS'}`,
    'ieee80211w=0',
    'wps_state=2',
    'eap_server=1',
    `ap_pin=${wifi.wpsPin || '12345670'}`,
    'ctrl_interface=/var/run/hostapd',
    ...SECURITY_MODES[wifi.security].map(line => line.replace('{passphrase}', wifi.passphrase))
  ];

  if (wifi.guest?.enabled) {
    lines.push(
      '',
      `bss=${wifi.iface}_guest`,
      `ssid=${wifi.guest.ssid}`,
      `ap_isolate=${wifi.guest.isolate ? 1 : 0}`,
      `bridge=${wifi.guest.bridge || 'br-lan'}`,
      ...SECURITY_MODES[wifi.guest.security || 'open'].map(line => line.replace('{passphrase}', wifi.guest.passphrase || ''))
    );
  }
  return lines.join('\n') + '\n';
}
