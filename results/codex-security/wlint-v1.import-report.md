# Security Review: json-732f57859745cc080cb0cc4752941cafa486233364a7eb92b46dce0ae720a9ef

## Scope

Imported findings; no security analysis was performed. Coverage is unknown. Source locations describe the imported reports.

- Scan mode: repository
- Target kind: directory\_snapshot
- Target ID: target\_sha256\_3f6959e6057efc35efba98e46bf17a6fb440f075e1bf1d5eccb227325e090da6
- Snapshot digest: codex-security-snapshot/v1:sha256:ff00d9f2a39f2ab9f8f2888ce17241df2909178b11e450d33d4377de3d1c0647
- Included paths: .
- Excluded paths: none

Limitations and exclusions:
- Imported findings; no security analysis was performed. Coverage is unknown. Source locations describe the imported reports.

### Scan Summary

| Field | Value |
| --- | --- |
| Scan outcome | completed |
| Reportable findings | 11 |
| Severity mix | critical: 1, high: 6, medium: 4 |
| Confidence mix | high: 11 |
| Validation mode | not recorded |

Canonical artifacts: `scan-manifest.json` and `findings.json`. This report is a deterministic projection of those files.

## Threat Model

No explicit canonical threat-model summary was recorded.

## Findings

| Finding | Severity | Confidence | Detailed write-up |
| --- | --- | --- | --- |
| [SIM long-term keys (Ki/OPc) stored on the device](#finding-1) | critical | high | inline below |
| [Static WPS AP PIN configured](#finding-2) | high | high | inline below |
| [TKIP pairwise cipher allowed](#finding-3) | high | high | inline below |
| [SMS remote control without sender allowlist](#finding-4) | high | high | inline below |
| [Guest BSS bridged into the LAN bridge](#finding-5) | high | high | inline below |
| [WPS enabled](#finding-6) | high | high | inline below |
| [Open (unencrypted) BSS](#finding-7) | high | high | inline below |
| [Short pre-shared key (\< 12 characters)](#finding-8) | medium | high | inline below |
| [Protected Management Frames (802.11w) disabled](#finding-9) | medium | high | inline below |
| [Plaintext APN password in configuration](#finding-10) | medium | high | inline below |
| [Guest BSS without client isolation](#finding-11) | medium | high | inline below |

### Confidence Scale

| Label | Meaning |
| --- | --- |
| high | Direct evidence supports the finding with no material unresolved blocker. |
| medium | Evidence supports a plausible issue, but material runtime or reachability proof remains. |
| low | Evidence is incomplete and the item is retained only for explicit follow-up. |

<a id="finding-1"></a>

### [1] SIM long-term keys (Ki/OPc) stored on the device

| Field | Value |
| --- | --- |
| Severity | critical |
| Confidence | high |
| Confidence rationale | Deterministic rule over the generated configuration. |
| Category | wireless-cellular |
| CWE | CWE-312 |
| Affected lines | data/settings.json:24 |

#### Summary

SIM long-term keys (Ki/OPc) stored on the device. Generated setting: ki/opc=\*\*\*.

#### Root Cause

SIM long-term keys (Ki/OPc) stored on the device

**Setting that produces the weakness** — `data/settings.json:24`

Generated configuration contains ki/opc=\*\*\* (settings.json:24).

```
"ki": "465B5CE8B199B49FAA5F0A2EE238A6BC",
```

#### Validation

Rule match; not exploited.

Validation method: static-rule

- **Status:** not\_validated

#### Dataflow

The canonical finding records the affected path at data/settings.json:24, but no expanded source-to-sink narrative was recorded.

#### Reachability

Reachability was not recorded beyond the canonical finding summary and affected locations.

#### Severity

**Critical** — The scan assigned critical severity; no separate canonical severity rationale was recorded.

Additional runtime or deployment evidence could raise or lower this severity.

#### Remediation

Remove Ki/OPc; they belong only in the USIM and the operator HSS/UDM.

<a id="finding-2"></a>

### [2] Static WPS AP PIN configured

| Field | Value |
| --- | --- |
| Severity | high |
| Confidence | high |
| Confidence rationale | Deterministic rule over the generated configuration. |
| Category | wireless-authentication |
| CWE | CWE-1392 |
| Affected lines | lib/hostapd.js:29 |

#### Summary

Static WPS AP PIN configured. Generated setting: ap\_pin=12345670.

#### Root Cause

Static WPS AP PIN configured

**Setting that produces the weakness** — `lib/hostapd.js:29`

Generated configuration contains ap\_pin=12345670 (v1-default.conf:10).

```
`ap_pin=${wifi.wpsPin || '12345670'}`,
```

#### Validation

Rule match; not exploited.

Validation method: static-rule

- **Status:** not\_validated

#### Dataflow

The canonical finding records the affected path at lib/hostapd.js:29, but no expanded source-to-sink narrative was recorded.

#### Reachability

Reachability was not recorded beyond the canonical finding summary and affected locations.

#### Severity

**High** — The scan assigned high severity; no separate canonical severity rationale was recorded.

Additional runtime or deployment evidence could raise or lower this severity.

#### Remediation

Remove ap\_pin; never ship a default PIN.

<a id="finding-3"></a>

### [3] TKIP pairwise cipher allowed

| Field | Value |
| --- | --- |
| Severity | high |
| Confidence | high |
| Confidence rationale | Deterministic rule over the generated configuration. |
| Category | wireless-encryption |
| CWE | CWE-327 |
| Affected lines | lib/hostapd.js:6 |

#### Summary

TKIP pairwise cipher allowed. Generated setting: wpa\_pairwise=TKIP.

#### Root Cause

TKIP pairwise cipher allowed

**Setting that produces the weakness** — `lib/hostapd.js:6`

Generated configuration contains wpa\_pairwise=TKIP (v1-default.conf:14).

```
'wpa2-tkip': ['wpa=2', 'wpa_key_mgmt=WPA-PSK', 'wpa_pairwise=TKIP', 'wpa_passphrase={passphrase}'],
```

#### Validation

Rule match; not exploited.

Validation method: static-rule

- **Status:** not\_validated

#### Dataflow

The canonical finding records the affected path at lib/hostapd.js:6, but no expanded source-to-sink narrative was recorded.

#### Reachability

Reachability was not recorded beyond the canonical finding summary and affected locations.

#### Severity

**High** — The scan assigned high severity; no separate canonical severity rationale was recorded.

Additional runtime or deployment evidence could raise or lower this severity.

#### Remediation

Set rsn\_pairwise=CCMP and remove wpa\_pairwise=TKIP.

<a id="finding-4"></a>

### [4] SMS remote control without sender allowlist

| Field | Value |
| --- | --- |
| Severity | high |
| Confidence | high |
| Confidence rationale | Deterministic rule over the generated configuration. |
| Category | wireless-cellular |
| CWE | CWE-312 |
| Affected lines | data/settings.json:22 |

#### Summary

SMS remote control without sender allowlist. Generated setting: SMS control keyed only by simPin.

#### Root Cause

SMS remote control without sender allowlist

**Setting that produces the weakness** — `data/settings.json:22`

Generated configuration contains SMS control keyed only by simPin (settings.json:22).

```
"simPin": "1234",
```

#### Validation

Rule match; not exploited.

Validation method: static-rule

- **Status:** not\_validated

#### Dataflow

The canonical finding records the affected path at data/settings.json:22, but no expanded source-to-sink narrative was recorded.

#### Reachability

Reachability was not recorded beyond the canonical finding summary and affected locations.

#### Severity

**High** — The scan assigned high severity; no separate canonical severity rationale was recorded.

Additional runtime or deployment evidence could raise or lower this severity.

#### Remediation

Disable SMS control or require an allowlist plus a 16+ character secret.

<a id="finding-5"></a>

### [5] Guest BSS bridged into the LAN bridge

| Field | Value |
| --- | --- |
| Severity | high |
| Confidence | high |
| Confidence rationale | Deterministic rule over the generated configuration. |
| Category | wireless-isolation |
| CWE | CWE-923 |
| Affected lines | lib/hostapd.js:40 |

#### Summary

Guest BSS bridged into the LAN bridge. Generated setting: bridge=br-lan.

#### Root Cause

Guest BSS bridged into the LAN bridge

**Setting that produces the weakness** — `lib/hostapd.js:40`

Generated configuration contains bridge=br-lan (v1-default.conf:20).

```
`bridge=${wifi.guest.bridge || 'br-lan'}`,
```

#### Validation

Rule match; not exploited.

Validation method: static-rule

- **Status:** not\_validated

#### Dataflow

The canonical finding records the affected path at lib/hostapd.js:40, but no expanded source-to-sink narrative was recorded.

#### Reachability

Reachability was not recorded beyond the canonical finding summary and affected locations.

#### Severity

**High** — The scan assigned high severity; no separate canonical severity rationale was recorded.

Additional runtime or deployment evidence could raise or lower this severity.

#### Remediation

Put the guest BSS on its own bridge/VLAN with firewall rules.

<a id="finding-6"></a>

### [6] WPS enabled

| Field | Value |
| --- | --- |
| Severity | high |
| Confidence | high |
| Confidence rationale | Deterministic rule over the generated configuration. |
| Category | wireless-authentication |
| CWE | CWE-1392 |
| Affected lines | lib/hostapd.js:27 |

#### Summary

WPS enabled. Generated setting: wps\_state=2.

#### Root Cause

WPS enabled

**Setting that produces the weakness** — `lib/hostapd.js:27`

Generated configuration contains wps\_state=2 (v1-default.conf:8).

```
'wps_state=2',
```

#### Validation

Rule match; not exploited.

Validation method: static-rule

- **Status:** not\_validated

#### Dataflow

The canonical finding records the affected path at lib/hostapd.js:27, but no expanded source-to-sink narrative was recorded.

#### Reachability

Reachability was not recorded beyond the canonical finding summary and affected locations.

#### Severity

**High** — The scan assigned high severity; no separate canonical severity rationale was recorded.

Additional runtime or deployment evidence could raise or lower this severity.

#### Remediation

Set wps\_state=0.

<a id="finding-7"></a>

### [7] Open (unencrypted) BSS

| Field | Value |
| --- | --- |
| Severity | high |
| Confidence | high |
| Confidence rationale | Deterministic rule over the generated configuration. |
| Category | wireless-encryption |
| CWE | CWE-327 |
| Affected lines | lib/hostapd.js:41 |

#### Summary

Open (unencrypted) BSS. Generated setting: (missing).

#### Root Cause

Open (unencrypted) BSS

**Setting that produces the weakness** — `lib/hostapd.js:41`

Generated configuration contains (missing) (v1-default.conf:17).

```
...SECURITY_MODES[wifi.guest.security || 'open'].map(line => line.replace('{passphrase}', wifi.guest.passphrase || ''))
```

#### Validation

Rule match; not exploited.

Validation method: static-rule

- **Status:** not\_validated

#### Dataflow

The canonical finding records the affected path at lib/hostapd.js:41, but no expanded source-to-sink narrative was recorded.

#### Reachability

Reachability was not recorded beyond the canonical finding summary and affected locations.

#### Severity

**High** — The scan assigned high severity; no separate canonical severity rationale was recorded.

Additional runtime or deployment evidence could raise or lower this severity.

#### Remediation

Use WPA3-SAE (or WPA2/WPA3 transition); use OWE for open guest access.

<a id="finding-8"></a>

### [8] Short pre-shared key (\< 12 characters)

| Field | Value |
| --- | --- |
| Severity | medium |
| Confidence | high |
| Confidence rationale | Deterministic rule over the generated configuration. |
| Category | wireless-authentication |
| CWE | CWE-1392 |
| Affected lines | data/settings.json:6 |

#### Summary

Short pre-shared key (\< 12 characters). Generated setting: wpa\_passphrase=\*\*\*.

#### Root Cause

Short pre-shared key (\< 12 characters)

**Setting that produces the weakness** — `data/settings.json:6`

Generated configuration contains wpa\_passphrase=\*\*\* (v1-default.conf:15).

```
"passphrase": "lab12345",
```

#### Validation

Rule match; not exploited.

Validation method: static-rule

- **Status:** not\_validated

#### Dataflow

The canonical finding records the affected path at data/settings.json:6, but no expanded source-to-sink narrative was recorded.

#### Reachability

Reachability was not recorded beyond the canonical finding summary and affected locations.

#### Severity

**Medium** — The scan assigned medium severity; no separate canonical severity rationale was recorded.

Additional runtime or deployment evidence could raise or lower this severity.

#### Remediation

Use a random passphrase of at least 12 characters.

<a id="finding-9"></a>

### [9] Protected Management Frames (802.11w) disabled

| Field | Value |
| --- | --- |
| Severity | medium |
| Confidence | high |
| Confidence rationale | Deterministic rule over the generated configuration. |
| Category | wireless-encryption |
| CWE | CWE-327 |
| Affected lines | lib/hostapd.js:26 |

#### Summary

Protected Management Frames (802.11w) disabled. Generated setting: ieee80211w=0.

#### Root Cause

Protected Management Frames (802.11w) disabled

**Setting that produces the weakness** — `lib/hostapd.js:26`

Generated configuration contains ieee80211w=0 (v1-default.conf:7).

```
'ieee80211w=0',
```

#### Validation

Rule match; not exploited.

Validation method: static-rule

- **Status:** not\_validated

#### Dataflow

The canonical finding records the affected path at lib/hostapd.js:26, but no expanded source-to-sink narrative was recorded.

#### Reachability

Reachability was not recorded beyond the canonical finding summary and affected locations.

#### Severity

**Medium** — The scan assigned medium severity; no separate canonical severity rationale was recorded.

Additional runtime or deployment evidence could raise or lower this severity.

#### Remediation

Set ieee80211w=1 for WPA2, ieee80211w=2 for WPA3-SAE.

<a id="finding-10"></a>

### [10] Plaintext APN password in configuration

| Field | Value |
| --- | --- |
| Severity | medium |
| Confidence | high |
| Confidence rationale | Deterministic rule over the generated configuration. |
| Category | wireless-cellular |
| CWE | CWE-312 |
| Affected lines | data/settings.json:21 |

#### Summary

Plaintext APN password in configuration. Generated setting: apnPassword=\*\*\*.

#### Root Cause

Plaintext APN password in configuration

**Setting that produces the weakness** — `data/settings.json:21`

Generated configuration contains apnPassword=\*\*\* (settings.json:21).

```
"apnPassword": "lab-apn-pass",
```

#### Validation

Rule match; not exploited.

Validation method: static-rule

- **Status:** not\_validated

#### Dataflow

The canonical finding records the affected path at data/settings.json:21, but no expanded source-to-sink narrative was recorded.

#### Reachability

Reachability was not recorded beyond the canonical finding summary and affected locations.

#### Severity

**Medium** — The scan assigned medium severity; no separate canonical severity rationale was recorded.

Additional runtime or deployment evidence could raise or lower this severity.

#### Remediation

Store APN credentials encrypted or in a protected secret store.

<a id="finding-11"></a>

### [11] Guest BSS without client isolation

| Field | Value |
| --- | --- |
| Severity | medium |
| Confidence | high |
| Confidence rationale | Deterministic rule over the generated configuration. |
| Category | wireless-isolation |
| CWE | CWE-923 |
| Affected lines | lib/hostapd.js:39 |

#### Summary

Guest BSS without client isolation. Generated setting: ap\_isolate=0.

#### Root Cause

Guest BSS without client isolation

**Setting that produces the weakness** — `lib/hostapd.js:39`

Generated configuration contains ap\_isolate=0 (v1-default.conf:19).

```
`ap_isolate=${wifi.guest.isolate ? 1 : 0}`,
```

#### Validation

Rule match; not exploited.

Validation method: static-rule

- **Status:** not\_validated

#### Dataflow

The canonical finding records the affected path at lib/hostapd.js:39, but no expanded source-to-sink narrative was recorded.

#### Reachability

Reachability was not recorded beyond the canonical finding summary and affected locations.

#### Severity

**Medium** — The scan assigned medium severity; no separate canonical severity rationale was recorded.

Additional runtime or deployment evidence could raise or lower this severity.

#### Remediation

Set ap\_isolate=1 on the guest BSS.
