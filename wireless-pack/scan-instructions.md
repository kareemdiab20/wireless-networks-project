# Wireless security review instructions

This repository may configure or operate wireless network equipment: Wi-Fi access points
(hostapd, wpa_supplicant, OpenWrt UCI, vendor controllers) and cellular links or cores
(LTE/5G modems, APN profiles, SIM/USIM credentials, SMS control channels).

In addition to the usual application review, treat the following as security-relevant
and report them when the code can produce them, citing the exact file and line that
generates the setting:

1. **Link-layer encryption.** Any code path that can emit an open network, WEP, WPA1,
   or TKIP-only pairwise ciphers for a non-guest network. Prefer WPA3-SAE or WPA2/WPA3
   transition with CCMP only.
2. **Management-frame protection.** `ieee80211w=0` or PMF disabled when WPA2/WPA3 is used
   (allows deauthentication/disassociation attacks). WPA3-SAE requires `ieee80211w=2`.
3. **WPS.** `wps_state` enabled, especially with a static or default `ap_pin`
   (PIN brute force, Pixie-Dust).
4. **Passphrase policy.** WPA-PSK passphrases shorter than 8 or longer than 63 characters,
   default/weak passphrases, or no strength check before applying.
5. **Guest and client isolation.** Guest BSS without `ap_isolate=1`, guest BSS bridged into
   the management/LAN bridge, or an open guest network that reaches internal services.
6. **Configuration-file injection.** User-controlled values (SSID, passphrase, interface,
   bridge, country) written into hostapd/UCI/modem configuration without rejecting newline
   or control characters, which lets an attacker add arbitrary directives.
7. **Station privacy.** Unauthenticated endpoints that expose connected station MAC
   addresses, hostnames, or signal data.
8. **Cellular credentials.** SIM `Ki`/`OPc`, APN passwords, or SIM PINs stored in plaintext
   or returned by an API. `Ki`/`OPc` must never leave the HSS/SIM.
9. **SMS / out-of-band control.** SMS or modem AT-command handlers that execute actions
   without an authenticated sender allowlist, rely only on a short PIN, or log secrets.
10. **Management plane.** Default administrator credentials, predictable session tokens,
    unauthenticated control endpoints, and secrets written to logs.

For every wireless finding, explain the over-the-air attack it enables (who can exploit it,
from what range, and what they gain), and state the standards-based fix.
