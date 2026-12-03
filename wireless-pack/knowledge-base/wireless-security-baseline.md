# Wireless security baseline (knowledge base for Codex Security)

## Wi-Fi (IEEE 802.11 / hostapd)
| Setting | Secure value | Why |
|---|---|---|
| `wpa_key_mgmt` | `SAE` (WPA3) or `WPA-PSK SAE` transition | SAE resists offline dictionary attacks on the 4-way handshake. |
| `rsn_pairwise` | `CCMP` only | TKIP and WEP are deprecated (IEEE 802.11-2012 deprecates TKIP; WEP keys are recoverable in minutes). |
| `ieee80211w` | `1` (WPA2) or `2` (WPA3) | 802.11w Protected Management Frames stop forged deauth/disassoc frames. |
| `wps_state` | `0` | WPS PIN mode can be brute forced (split 4+3 digit check) and is exposed to Pixie-Dust attacks. |
| `ap_isolate` | `1` on guest BSS | Prevents guest stations from attacking each other. |
| guest `bridge` | separate bridge/VLAN, not `br-lan` | Guest traffic must not reach the management LAN. |
| passphrase | 8–63 chars, high entropy | Required by IEEE 802.11i; short PSKs fall to handshake cracking. |
| config values | no `\n`, `\r`, or control chars | hostapd parses one directive per line. |

## Cellular (3GPP LTE/5G)
- `Ki` and `OPc` are long-term subscriber keys (3GPP TS 33.401 / 35.206). They live in the
  USIM and the HSS/UDM only; a CPE or router UI must never store or return them.
- APN credentials and SIM PIN are secrets: store them protected and never echo them back.
- SMS is not an authenticated channel: sender numbers can be spoofed (SMS spoofing via SS7
  or SMS gateways). Remote-control SMS needs an allowlist plus a strong secret or should be
  disabled.

## Management plane
- No default credentials; force a change on first login.
- Session tokens from a CSPRNG (`crypto.randomBytes`), not `Math.random`.
- Never log passphrases, PINs, or keys.
