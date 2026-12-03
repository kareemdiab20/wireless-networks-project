// Builds slides/Wireless-Security-Pack.pptx. Needs pptxgenjs:  NODE_PATH=<dir with node_modules> node slides/build-deck.cjs
// REPO_URL (env) overrides the project repository link shown (and linked) on slides 1 and 12.
const path = require('path');
const fs = require('fs');
const pptxgen = require('pptxgenjs');

const ROOT = path.resolve(__dirname, '..');
const REPO_LINK = process.env.REPO_URL || 'https://github.com/kareemdiab20/wireless-networks-project';
const REPO_URL = REPO_LINK.replace(/^https?:\/\//, ''); // label shown on the slide
const repoRun = extra => ({ text: REPO_URL, options: { color: AMBER, hyperlink: { url: REPO_LINK, tooltip: 'Project repository on GitHub' }, ...extra } });
const runtime = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/runtime-check.json'), 'utf8'));
const lintV1 = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/wlint/v1.json'), 'utf8')).findings;
const lintV2 = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/wlint/v2.json'), 'utf8')).findings;
const coverage = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/coverage.json'), 'utf8'));
const count = (list, s) => list.filter(f => f.severity === s).length;

const NAVY = '12324A', TEAL = '0F8B8D', AMBER = 'E8A33D', RED = 'C8423B', INK = '1D2731', MUTED = '5E6B78', LIGHT = 'EEF3F6', WHITE = 'FFFFFF';
const HEAD = 'Cambria', BODY = 'Calibri';

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5 in
pres.author = 'Kareem Diab';
pres.title = 'Wireless Security Pack for Codex Security';
pres.theme = { headFontFace: HEAD, bodyFontFace: BODY };

pres.defineSlideMaster({
  title: 'CONTENT', background: { color: WHITE },
  objects: [
    { text: { text: 'Kareem Diab  |  Wireless Networks  |  An-Najah National University', options: { x: 0.6, y: 7.0, w: 8, h: 0.3, fontFace: BODY, fontSize: 10, color: MUTED } } }
  ],
  slideNumber: { x: 12.3, y: 7.0, w: 0.5, h: 0.3, fontFace: BODY, fontSize: 10, color: MUTED }
});

function content(kicker, title) {
  const s = pres.addSlide({ masterName: 'CONTENT' });
  s.addText(kicker.toUpperCase(), { x: 0.6, y: 0.35, w: 12, h: 0.35, fontFace: BODY, fontSize: 12, bold: true, color: TEAL, charSpacing: 2, margin: 0, isTextBox: true });
  s.addText(title, { x: 0.6, y: 0.7, w: 12.1, h: 0.85, fontFace: HEAD, fontSize: 32, bold: true, color: INK, margin: 0, isTextBox: true });
  return s;
}
const shadow = () => ({ type: 'outer', color: '000000', opacity: 0.12, blur: 6, offset: 2, angle: 90 });
function card(s, x, y, w, h, fill = LIGHT) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: fill }, line: { color: fill }, shadow: shadow() });
}
function badge(s, x, y, label, color) {
  s.addShape(pres.shapes.OVAL, { x, y, w: 0.55, h: 0.55, fill: { color }, line: { color } });
  s.addText(label, { x, y, w: 0.55, h: 0.55, align: 'center', valign: 'middle', fontFace: BODY, fontSize: 14, bold: true, color: WHITE, margin: 0, isTextBox: true });
}
// Lines need non-negative width/height; direction is set with flipH / flipV.
const arrow = (s, x1, y1, x2, y2) => s.addShape(pres.shapes.LINE, {
  x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
  flipH: x2 < x1, flipV: y2 < y1, line: { color: MUTED, width: 1.5, endArrowType: 'triangle' }
});

// 1. Title
{
  const s = pres.addSlide();
  s.background = { color: NAVY };
  s.addText('WIRELESS NETWORKS  ·  COURSE PROJECT', { x: 0.8, y: 1.3, w: 11, h: 0.4, fontFace: BODY, fontSize: 14, bold: true, color: AMBER, charSpacing: 3, margin: 0, isTextBox: true });
  s.addText('A Wireless Security Pack for Codex Security', { x: 0.8, y: 1.9, w: 11.5, h: 1.6, fontFace: HEAD, fontSize: 44, bold: true, color: WHITE, margin: 0, isTextBox: true });
  s.addText('Finding Wi-Fi and cellular misconfigurations in access-point management software', { x: 0.8, y: 3.55, w: 11, h: 0.6, fontFace: BODY, fontSize: 20, color: 'C9D6E0', margin: 0, isTextBox: true });
  s.addText([
    { text: 'Kareem Diab', options: { bold: true, breakLine: true } },
    { text: 'Supervisor: Dr. Jehad M. Hamamreh  ·  An-Najah National University', options: { breakLine: true } },
    repoRun()
  ], { x: 0.8, y: 5.0, w: 11, h: 1.3, fontFace: BODY, fontSize: 16, color: WHITE, margin: 0, isTextBox: true });
  s.addNotes('مرحبا، مشروعي عن Codex Security، وهي أداة من OpenAI بتراجع الكود وبتلاقي فيه ثغرات أمنية باستخدام الذكاء الاصطناعي. الدكتور طلب مني أربطها بأمن الشبكات اللاسلكية: الواي فاي والشبكات الخلوية. فعملت إضافة اسمها Wireless Security Pack بتعلّم الأداة على ثغرات الشبكات اللاسلكية، وجربتها على تطبيق إدارة access point كتبته للتجربة. رابط GitHub تحت.');
}

// 2. Problem
{
  const s = content('The problem', 'Most wireless attacks use a setting, not a broken cipher');
  const items = [
    ['WEP / TKIP / open guest', 'Traffic can be read or keys recovered', RED],
    ['802.11w (PMF) off', 'Anyone in range can forge deauth frames and kick users off', AMBER],
    ['WPS with a fixed PIN', 'PIN brute-forced in ~11,000 tries', AMBER],
    ['SIM Ki / SMS control', 'Cellular root key exposed; spoofed SMS runs commands', RED]
  ];
  items.forEach(([h, d, c], i) => {
    const x = 0.6 + i * 3.08;
    card(s, x, 1.85, 2.85, 2.55);
    s.addShape(pres.shapes.OVAL, { x: x + 0.3, y: 2.1, w: 0.42, h: 0.42, fill: { color: c }, line: { color: c } });
    s.addText(h, { x: x + 0.3, y: 2.7, w: 2.35, h: 0.75, fontFace: HEAD, fontSize: 17, bold: true, color: INK, margin: 0, valign: 'top', isTextBox: true });
    s.addText(d, { x: x + 0.3, y: 3.45, w: 2.35, h: 0.85, fontFace: BODY, fontSize: 14, color: MUTED, margin: 0, valign: 'top', isTextBox: true });
  });
  card(s, 0.6, 4.75, 12.1, 1.75, NAVY);
  s.addText([
    { text: 'These settings are written by software. ', options: { bold: true, color: AMBER } },
    { text: 'Web consoles and controllers generate hostapd.conf and modem settings for every access point they manage, so one bug in that code reaches the whole network. Reviewing that code is a wireless security task.', options: { color: WHITE } }
  ], { x: 0.95, y: 4.95, w: 11.4, h: 1.35, fontFace: BODY, fontSize: 17, margin: 0, valign: 'middle', isTextBox: true });
  s.addNotes('أغلب الهجمات على الواي فاي ما بتكسر التشفير نفسه، بتستغل إعداد غلط: WEP أو TKIP، أو إن الـ PMF مطفي فأي حدا قريب بقدر يفصل المستخدمين، أو WPS بـ PIN ثابت. وبالخلوي: مفتاح الشريحة Ki محفوظ عالجهاز أو أوامر SMS بتشتغل من أي رقم. الفكرة المهمة: هاي الإعدادات ما بنكتبها بإيدنا، برنامج الإدارة هو اللي بكتبها، فلو فيه غلطة بتنتقل لكل الشبكة.');
}

// 3. Original project
{
  const s = content('The original project', 'Codex Security: an AI reviewer for source code');
  const steps = [['1', 'Threat model', 'reads the repo, maps entry points and assets'], ['2', 'Discover', 'searches for candidate vulnerabilities'], ['3', 'Validate', 'checks each finding against the code'], ['4', 'Patch', 'proposes and verifies a fix'], ['5', 'Report', 'findings.json, Markdown, SARIF']];
  steps.forEach(([n, h, d], i) => {
    const x = 0.6 + i * 2.48;
    card(s, x, 1.9, 2.22, 2.5);
    badge(s, x + 0.25, 2.12, n, TEAL);
    s.addText(h, { x: x + 0.25, y: 2.85, w: 1.85, h: 0.5, fontFace: HEAD, fontSize: 18, bold: true, color: INK, margin: 0, isTextBox: true });
    s.addText(d, { x: x + 0.25, y: 3.35, w: 1.85, h: 0.95, fontFace: BODY, fontSize: 14, color: MUTED, margin: 0, valign: 'top', isTextBox: true });
    if (i < 4) arrow(s, x + 2.24, 3.15, x + 2.46, 3.15);
  });
  s.addText([
    { text: 'Package: ', options: { bold: true } }, { text: '@openai/codex-security (CLI + TypeScript SDK), signed in with ChatGPT', options: { breakLine: true } },
    { text: 'Extension points used here: ', options: { bold: true } }, { text: 'scan instructions file, knowledge base, findings import', options: { breakLine: true } },
    { text: 'Gap: ', options: { bold: true, color: RED } }, { text: 'its rules are general; nothing about WPA modes, 802.11w, WPS, guest isolation or SIM keys' }
  ], { x: 0.6, y: 4.85, w: 12.1, h: 1.7, fontFace: BODY, fontSize: 17, color: INK, margin: 0, paraSpaceAfter: 6, isTextBox: true });
  s.addNotes('المشروع الأصلي Codex Security. بشتغل بخمس مراحل: ببني threat model للمشروع، بدوّر على ثغرات، بتحقق منها، بقترح patch، وبطلع تقرير. بنزل كـ npm package وبشتغل من التيرمنال. النقطة المهمة إنه أداة عامة: ما عندها معرفة خاصة بإعدادات الراديو مثل WPA3 أو 802.11w أو WPS أو مفاتيح الشريحة. هون بتيجي إضافتي.');
}

// 4. Contribution architecture
{
  const s = content('My contribution', 'The Wireless Security Pack plugs into Codex Security');
  const box = (x, y, w, h, t, sub, color) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color }, line: { color }, shadow: shadow() });
    s.addText([{ text: t, options: { bold: true, breakLine: true, fontSize: 16 } }, { text: sub, options: { fontSize: 12 } }], { x, y, w, h, align: 'center', valign: 'middle', fontFace: BODY, color: WHITE, margin: 4, isTextBox: true });
  };
  box(0.6, 2.0, 2.6, 1.1, 'WiFiAdmin code', 'testbed v1 / v2', MUTED);
  box(4.1, 1.75, 3.0, 1.0, 'Wireless pack', 'instructions + knowledge base', TEAL);
  box(4.1, 3.05, 3.0, 1.0, 'Codex Security', 'AI model scan', NAVY);
  box(0.6, 4.45, 2.6, 1.1, 'hostapd.conf', 'generated by the app', MUTED);
  box(4.1, 4.45, 3.0, 1.1, 'wlint', '16 deterministic rules', TEAL);
  box(8.0, 4.45, 2.4, 1.1, 'Import bridge', 'native findings format', TEAL);
  box(8.0, 2.4, 2.4, 1.3, 'Codex Security', 'saved scans · import · SARIF', NAVY);
  box(11.0, 2.4, 1.75, 3.15, 'Results', 'findings, SARIF, v1→v2 compare', AMBER);
  arrow(s, 5.6, 2.75, 5.6, 3.05);
  arrow(s, 3.2, 2.55, 4.1, 3.4);
  arrow(s, 1.9, 3.1, 1.9, 4.45);
  arrow(s, 3.2, 5.0, 4.1, 5.0);
  arrow(s, 7.1, 5.0, 8.0, 5.0);
  arrow(s, 9.2, 4.45, 9.2, 3.7);
  arrow(s, 10.4, 3.05, 11.0, 3.05);
  arrow(s, 7.1, 3.55, 8.0, 3.3);
  s.addText('Teal = what I built. Nothing inside Codex Security was patched: the pack uses its documented config (-c codex-security.yaml) and import commands, so it keeps working after updates.', { x: 0.6, y: 5.9, w: 12.1, h: 0.75, fontFace: BODY, fontSize: 15, color: MUTED, margin: 0, isTextBox: true });
  s.addNotes('هاي الإضافة تبعتي، الأشياء الخضرا هي اللي أنا عملتها. أولًا: Wireless pack، وهو ملف تعليمات وقاعدة معرفة بنضيفهم لـ Codex Security من خلال ملف الإعدادات الرسمي تبعه. ثانيًا: أداة wlint، بتفحص ملف hostapd.conf اللي بطلعه البرنامج بقواعد ثابتة بدون ذكاء اصطناعي. ثالثًا: جسر بحوّل نتائج wlint لنفس الصيغة الأصلية تبعت Codex Security، فبنقدر نستوردها جواته. ما عدّلت كود الأداة نفسها، استخدمت نقاط التوسعة الرسمية فيها، وهيك الإضافة بتضل شغالة لما الأداة تتحدث.');
}

// 5. Pack knowledge
{
  const s = content('Wireless knowledge added', 'Ten wireless review rules for the AI scanner');
  const rules = [
    ['Link encryption', 'no open, WEP, WPA1 or TKIP; WPA3-SAE / CCMP'], ['Management frames', 'ieee80211w=1 (WPA2), =2 (WPA3)'],
    ['WPS', 'wps_state=0, no default ap_pin'], ['Passphrase policy', '8–63 chars, strength check before apply'],
    ['Guest isolation', 'ap_isolate=1, separate bridge/VLAN'], ['Config injection', 'reject \\n and control chars in SSID, key, iface'],
    ['Station privacy', 'no MAC list without login'], ['Cellular keys', 'Ki/OPc only in USIM and HSS'],
    ['SMS control', 'sender allowlist + strong secret, or off'], ['Management plane', 'no default password, CSPRNG tokens, no secrets in logs']
  ];
  rules.forEach(([h, d], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 0.6 + col * 6.15, y = 1.8 + row * 0.98;
    card(s, x, y, 5.95, 0.82);
    badge(s, x + 0.18, y + 0.135, String(i + 1), i >= 7 ? AMBER : TEAL);
    s.addText([{ text: h + '  ', options: { bold: true, color: INK } }, { text: d, options: { color: MUTED } }], { x: x + 0.9, y, w: 4.9, h: 0.82, fontFace: BODY, fontSize: 15, valign: 'middle', margin: 0, isTextBox: true });
  });
  s.addText('For each wireless finding the model must say who can exploit it, from what range, and the standards-based fix.', { x: 0.6, y: 6.75 - 0.05, w: 12.1, h: 0.3, fontFace: BODY, fontSize: 13, italic: true, color: MUTED, margin: 0, isTextBox: true });
  s.addNotes('هاي القواعد العشر اللي ضفتها كتعليمات للذكاء الاصطناعي: التشفير، حماية إطارات الإدارة 802.11w، WPS، طول كلمة السر، عزل شبكة الضيوف، حقن الإعدادات، خصوصية الأجهزة المتصلة، مفاتيح الشريحة، التحكم بالـ SMS، وأمان لوحة الإدارة. البرتقالي هو الجزء الخلوي. وطلبت من النموذج يوضح لكل ثغرة مين بقدر يستغلها ومن أي مسافة وشو الحل حسب المعايير.');
}

// 6. wlint + injection
{
  const s = content('wlint', 'A rule checker for the generated hostapd.conf');
  card(s, 0.6, 1.85, 5.7, 4.6);
  s.addText([
    { text: 'How it works', options: { bold: true, fontSize: 19, color: INK, breakLine: true } },
    { text: 'Splits hostapd.conf into BSS blocks (main + each guest bss=)', options: { bullet: true, breakLine: true } },
    { text: '16 rules: ENC 4, PMF 2, WPS 2, PSK 2, ISO 2, CFG 1, CELL 3', options: { bullet: true, breakLine: true } },
    { text: 'Stable ID = rule + BSS + directive, so v1 and v2 match', options: { bullet: true, breakLine: true } },
    { text: 'Traces each setting back to the code line that wrote it (e.g. lib/hostapd.js:26)', options: { bullet: true, breakLine: true } },
    { text: 'Output: table, JSON, or native Codex Security findings', options: { bullet: true } }
  ], { x: 0.9, y: 2.05, w: 5.15, h: 4.2, fontFace: BODY, fontSize: 15, color: MUTED, margin: 0, paraSpaceAfter: 8, valign: 'top', isTextBox: true });
  s.addText('Config injection caught by CFG-01', { x: 6.75, y: 1.85, w: 6, h: 0.4, fontFace: HEAD, fontSize: 18, bold: true, color: INK, margin: 0, isTextBox: true });
  s.addText('SSID sent by the attacker:', { x: 6.75, y: 2.3, w: 6, h: 0.3, fontFace: BODY, fontSize: 13, color: MUTED, margin: 0, isTextBox: true });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.75, y: 2.65, w: 5.95, h: 0.55, rectRadius: 0.06, fill: { color: INK }, line: { color: INK } });
  s.addText('"Lab\\nwps_state=2\\nap_pin=00000000"', { x: 6.95, y: 2.65, w: 5.6, h: 0.55, fontFace: 'Courier New', fontSize: 14, color: AMBER, valign: 'middle', margin: 0, isTextBox: true });
  s.addText('v1 writes it into hostapd.conf:', { x: 6.75, y: 3.4, w: 6, h: 0.3, fontFace: BODY, fontSize: 13, color: MUTED, margin: 0, isTextBox: true });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.75, y: 3.75, w: 5.95, h: 1.75, rectRadius: 0.06, fill: { color: INK }, line: { color: INK } });
  s.addText([
    { text: 'ssid=Lab', options: { color: 'C9D6E0', breakLine: true } },
    { text: 'wps_state=2      ← injected', options: { color: AMBER, breakLine: true } },
    { text: 'ap_pin=00000000  ← injected', options: { color: AMBER, breakLine: true } },
    { text: '...', options: { color: 'C9D6E0', breakLine: true } },
    { text: 'wps_state=2      ← CFG-01: repeated', options: { color: 'F28B82' } }
  ], { x: 6.95, y: 3.8, w: 5.6, h: 1.65, fontFace: 'Courier New', fontSize: 13, margin: 0, valign: 'middle', isTextBox: true });
  s.addText('v2 rejects the same request: "SSID must be 1-32 printable characters" (HTTP 400).', { x: 6.75, y: 5.7, w: 5.95, h: 0.7, fontFace: BODY, fontSize: 14, bold: true, color: TEAL, margin: 0, isTextBox: true });
  s.addNotes('wlint بتقرأ ملف hostapd.conf وبتقسمه لكل شبكة لحال (الأساسية وشبكة الضيوف)، وفيها 16 قاعدة. كل نتيجة إلها معرّف ثابت فبنقدر نقارن النسخة القديمة بالجديدة، وبتربط كل إعداد بسطر الكود اللي كتبه. على اليمين مثال حقيقي من التجربة: المهاجم بحط اسم شبكة فيه سطر جديد، فبصير يضيف إعدادات من عنده مثل تشغيل WPS. hostapd بقرأ كل سطر كإعداد، فقاعدة CFG-01 بتلاقي الإعداد مكرر. النسخة المصلحة بترفض الطلب.');
}

// 7. Testbed
{
  const s = content('Testbed', 'WiFiAdmin: a test app with 14 known weaknesses');
  s.addText([
    { text: 'v1 (vulnerable): ', options: { bold: true, color: RED } }, { text: 'Node.js console that writes hostapd.conf for a main + guest network and manages an LTE uplink (APN, SIM, SMS remote control).', options: { breakLine: true } },
    { text: 'v2 (fixed): ', options: { bold: true, color: TEAL } }, { text: 'WPA2/WPA3 + CCMP only, PMF on, WPS off, isolated guest on br-guest, input checks, no Ki/OPc, SMS allowlist, scrypt password, 256-bit tokens, execFile.' }
  ], { x: 0.6, y: 1.75, w: 12.1, h: 1.25, fontFace: BODY, fontSize: 15, color: INK, margin: 0, paraSpaceAfter: 6, isTextBox: true });
  coverage.forEach((c, i) => {
    const col = i % 7, row = Math.floor(i / 7);
    const x = 0.6 + col * 1.74, y = 3.25 + row * 1.7;
    card(s, x, y, 1.6, 1.5, c.wireless ? 'E3F1F1' : LIGHT);
    s.addText(c.id, { x: x + 0.12, y: y + 0.08, w: 1.0, h: 0.32, fontFace: BODY, fontSize: 13, bold: true, color: c.wireless ? TEAL : MUTED, margin: 0, isTextBox: true });
    const short = { G01: 'Default admin/admin', G02: 'Weak session token', G03: 'Command injection', G04: 'hostapd.conf injection', G05: 'Open/WEP/TKIP', G06: 'PMF off', G07: 'WPS + fixed PIN', G08: 'Guest not isolated', G09: 'Passphrase in log', G10: 'Path traversal', G11: 'MAC list, no login', G12: 'Ki/OPc exposed', G13: 'SMS control open', G14: 'No PSK length check' }[c.id];
    s.addText(short, { x: x + 0.12, y: y + 0.42, w: 1.38, h: 0.95, fontFace: BODY, fontSize: 13, color: INK, margin: 0, valign: 'top', isTextBox: true });
  });
  s.addText('Teal = wireless-specific (10 of 14). The list is kept outside the scanned folders.', { x: 0.6, y: 6.62, w: 12, h: 0.3, fontFace: BODY, fontSize: 12, italic: true, color: MUTED, margin: 0, isTextBox: true });
  s.addNotes('عشان أقيس الأداة كتبت تطبيق تجريبي اسمه WiFiAdmin: بدير access point فيه شبكة رئيسية وشبكة ضيوف عن طريق hostapd، وكمان اتصال LTE. النسخة الأولى فيها 14 ثغرة معروفة، 10 منها لاسلكية (الأخضر). والنسخة الثانية مصلحة. حطيت قائمة الثغرات برا الفولدر اللي بنفحصه عشان الأداة ما تشوفها وتغش منها.');
}

// 8. wlint results chart
{
  const s = content('Result 1', 'wlint: 11 findings on v1, 0 after the fix');
  s.addChart(pres.charts.BAR, [
    { name: 'v1 (vulnerable)', labels: ['critical', 'high', 'medium'], values: ['critical', 'high', 'medium'].map(v => count(lintV1, v)) },
    { name: 'v2 (fixed)', labels: ['critical', 'high', 'medium'], values: ['critical', 'high', 'medium'].map(v => count(lintV2, v)) }
  ], {
    x: 0.6, y: 1.8, w: 7.4, h: 4.7, barDir: 'col', barGapWidthPct: 60,
    chartColors: [RED, TEAL], showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 12, dataLabelFontFace: BODY, dataLabelColor: INK,
    showLegend: true, legendPos: 'b', legendFontSize: 12, legendFontFace: BODY, legendColor: INK,
    catAxisLabelColor: INK, catAxisLabelFontSize: 13, catAxisLabelFontFace: BODY,
    valAxisLabelColor: MUTED, valAxisLabelFontSize: 11, valAxisMaxVal: 8, valAxisMajorUnit: 2,
    valGridLine: { color: 'DDE3E8', size: 0.5 }, catGridLine: { style: 'none' },
    showTitle: true, title: 'wlint findings by severity', titleFontSize: 14, titleColor: INK, titleFontFace: BODY
  });
  const stat = (y, big, label, color) => {
    s.addText(big, { x: 8.6, y, w: 4.1, h: 0.9, fontFace: HEAD, fontSize: 54, bold: true, color, margin: 0, isTextBox: true });
    s.addText(label, { x: 8.6, y: y + 0.9, w: 4.1, h: 0.5, fontFace: BODY, fontSize: 14, color: MUTED, margin: 0, isTextBox: true });
  };
  stat(1.85, '11 → 0', 'findings on the shipped settings, v1 → v2', INK);
  stat(3.45, '8 / 14', 'seeded weaknesses covered (all config-level)', TEAL);
  stat(5.05, '0', 'code-level weaknesses found by wlint, as expected', AMBER);
  s.addNotes('أول نتيجة: wlint طلعت 11 مشكلة على النسخة الأولى (وحدة critical، و6 high، و4 medium) وصفر على النسخة المصلحة. غطّت 8 من الـ 14 ثغرة، وهي كل الثغرات اللي على مستوى الإعدادات. ما لقت ولا ثغرة على مستوى الكود مثل كلمة السر الافتراضية أو path traversal، وهذا متوقع لأنها بتفحص الملف الناتج مش الكود. هون بيجي دور الذكاء الاصطناعي.');
}

// 9. Runtime table
{
  const s = content('Result 2', 'Runtime check: same requests to v1 and v2');
  const header = ['ID', 'Request sent', 'v1', 'v2'].map(t => ({ text: t, options: { bold: true, color: WHITE, fill: { color: NAVY } } }));
  const rows = runtime.map(r => [
    { text: r.id, options: { bold: true, color: INK } },
    { text: r.check, options: { color: INK } },
    { text: `vulnerable (${r.v1Detail.replace('update HTTP 200, ', '')})`, options: { color: RED, bold: true } },
    { text: `blocked (${r.v2Detail.replace('update HTTP 200, ', '')})`, options: { color: TEAL, bold: true } }
  ]);
  s.addTable([header, ...rows], {
    x: 0.6, y: 1.75, w: 12.1, colW: [0.8, 5.2, 3.3, 2.8], fontFace: BODY, fontSize: 13, rowH: 0.42,
    border: { type: 'solid', pt: 0.5, color: 'DDE3E8' }, fill: { color: WHITE }, valign: 'middle', margin: [0.03, 0.08, 0.03, 0.08]
  });
  s.addText('10 / 10 attacks succeed on v1 and fail on v2. Random localhost port; no shell-injection payloads sent (G03 checked by a unit test instead).', { x: 0.6, y: 6.5, w: 12.1, h: 0.4, fontFace: BODY, fontSize: 13, italic: true, color: MUTED, margin: 0, isTextBox: true });
  s.addNotes('ثاني نتيجة: شغلت النسختين فعليًا على جهازي وبعثت نفس الطلبات للثنتين. كل الهجمات العشرة نجحت على النسخة الأولى وانحظرت على الثانية: مثلًا admin/admin بدخل على v1 وما بدخل على v2، وطلب ../data/settings.json رجّع ملف الإعدادات كامل مع مفتاح الشريحة، ورسالة SMS من رقم غريب نفذت أمر. ما بعثت أوامر حقن حقيقية للشل لأسباب أمان، فحصت هاي الثغرة بـ unit test.');
}

// 10. Integration + refusal
{
  const s = content('Integration with Codex Security', 'wlint findings live inside Codex Security');
  card(s, 0.6, 1.85, 5.95, 3.9);
  s.addText([
    { text: 'What worked', options: { bold: true, fontSize: 19, color: TEAL, breakLine: true } },
    { text: 'Codex Security accepted the pack config (dry run: instructions + knowledge base loaded)', options: { bullet: true, breakLine: true } },
    { text: 'scan import: all 11 wlint findings passed its schema and were saved as a scan', options: { bullet: true, breakLine: true } },
    { text: 'export: SARIF and report produced by Codex Security itself', options: { bullet: true, breakLine: true } },
    { text: 'Imported IDs normalize back to the original ones, so AI and wlint findings compare with one tool', options: { bullet: true } }
  ], { x: 0.9, y: 2.05, w: 5.4, h: 4.3, fontFace: BODY, fontSize: 15, color: INK, margin: 0, paraSpaceAfter: 8, valign: 'top', isTextBox: true });
  card(s, 6.75, 1.85, 5.95, 3.9, 'FBEDEC');
  s.addText([
    { text: 'What was blocked', options: { bold: true, fontSize: 19, color: RED, breakLine: true } },
    { text: '3 AI scans (v1, v1 retry, fixed v2) stopped in the threat-model phase: "flagged for possible cybersecurity risk"', options: { bullet: true, breakLine: true } },
    { text: 'The fixed version was refused too, so the vulnerable code was not the cause', options: { bullet: true, breakLine: true } },
    { text: 'Needs OpenAI Trusted Access for Cyber; prompts were not reworded to bypass it', options: { bullet: true, breakLine: true } },
    { text: 'Commands to finish the AI comparison are in the repo', options: { bullet: true } }
  ], { x: 7.05, y: 2.05, w: 5.4, h: 4.3, fontFace: BODY, fontSize: 15, color: INK, margin: 0, paraSpaceAfter: 8, valign: 'top', isTextBox: true });
  const imported = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/codex-security/wlint-v1.findings.json'), 'utf8')).findings.slice(0, 3);
  s.addText('From the imported scan:', { x: 0.6, y: 5.95, w: 3, h: 0.3, fontFace: BODY, fontSize: 12, bold: true, color: MUTED, margin: 0, isTextBox: true });
  s.addText(imported.map((f, i) => ({ text: `${f.severity.level.toUpperCase().padEnd(7)} ${f.ruleId.padEnd(16)} ${f.locations[0].path}:${f.locations[0].startLine}  ${f.title}`, options: { breakLine: i < 2 } })),
    { x: 0.6, y: 6.25, w: 12.1, h: 0.7, fontFace: 'Courier New', fontSize: 11, color: INK, margin: 0, isTextBox: true });
  s.addNotes('الربط مع Codex Security: الأداة قبلت ملف الإعدادات تبع الـ pack، واستوردت كل نتائج wlint كـ scan جواتها، وطلّعت منها تقرير SARIF. بالمقابل، لما شغلت الفحص بالذكاء الاصطناعي، OpenAI وقفته بفلتر الأمان السيبراني، حتى على النسخة المصلحة، يعني المشكلة بالحساب مش بالكود. هذا بحتاج صلاحية Trusted Access من OpenAI، وما حاولت ألتف على الفلتر. الأوامر جاهزة بالمستودع لما توصل الصلاحية. وهاي كمان نتيجة: أدوات الذكاء الاصطناعي ممكن ترفض شغل دفاعي، فوجود أداة ثابتة مثل wlint مهم.');
}

// 11. Discussion
{
  const s = content('Discussion', 'Two layers that cover different weaknesses');
  const col = (x, title, color, items) => {
    card(s, x, 1.85, 3.85, 2.95);
    s.addText(title, { x: x + 0.3, y: 2.0, w: 3.3, h: 0.5, fontFace: HEAD, fontSize: 19, bold: true, color, margin: 0, isTextBox: true });
    s.addText(items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1 } })), { x: x + 0.3, y: 2.6, w: 3.35, h: 2.7, fontFace: BODY, fontSize: 15, color: INK, margin: 0, paraSpaceAfter: 6, valign: 'top', isTextBox: true });
  };
  col(0.6, 'wlint (rules)', TEAL, ['Reads the generated file', 'Always gives the same answer', 'Found all config-level weaknesses', 'Cannot see code bugs']);
  col(4.72, 'AI scan + pack', NAVY, ['Reads the code that writes the file', 'Can find logic bugs: auth, injection', 'Pack adds wireless context', 'Needs model access (not measured yet)']);
  col(8.84, 'Limitations', AMBER, ['Small testbed written for the study', 'Weaknesses known in advance', 'No radio hardware: PMF/WPS checked in the file', 'hostapd only, no OpenWrt UCI yet']);
  card(s, 0.6, 5.15, 12.1, 0.95, NAVY);
  s.addText('Lesson: use the AI reviewer for code, and keep a deterministic layer for radio settings, also as a fallback when the AI refuses.', { x: 0.9, y: 5.15, w: 11.5, h: 0.95, fontFace: BODY, fontSize: 16, bold: true, color: WHITE, valign: 'middle', margin: 0, isTextBox: true });
  s.addNotes('النقاش: الطبقتين بغطوا أشياء مختلفة. wlint بتقرأ الملف الناتج وبتعطي نفس الجواب كل مرة، وغطت كل ثغرات الإعدادات بس ما بتشوف أخطاء الكود. الذكاء الاصطناعي مع الـ pack بقرأ الكود نفسه وبلاقي أخطاء المنطق. القيود: التطبيق صغير وأنا كاتبه، الثغرات معروفة مسبقًا، وما استخدمت أجهزة راديو حقيقية فـ PMF وWPS فحصتهم بالملف مش عالهوا.');
}

// 12. Conclusion
{
  const s = pres.addSlide();
  s.background = { color: NAVY };
  s.addText('CONCLUSION', { x: 0.8, y: 0.7, w: 11, h: 0.4, fontFace: BODY, fontSize: 14, bold: true, color: AMBER, charSpacing: 3, margin: 0, isTextBox: true });
  s.addText('Codex Security, extended for Wi-Fi and LTE', { x: 0.8, y: 1.15, w: 11.7, h: 0.9, fontFace: HEAD, fontSize: 36, bold: true, color: WHITE, margin: 0, isTextBox: true });
  const items = [
    ['Built', 'Wireless pack (10 rules + knowledge base), wlint (16 rules), import bridge, testbed v1/v2, 8 unit tests'],
    ['Showed', '11 → 0 wlint findings; 10/10 runtime attacks blocked after the fix; findings imported into Codex Security'],
    ['Next', 'Run the AI scans with and without the pack once access is granted; test OpenWrt LuCI and Magma; over-the-air checks']
  ];
  items.forEach(([h, d], i) => {
    const y = 2.4 + i * 1.15;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.8, y, w: 11.7, h: 0.95, rectRadius: 0.08, fill: { color: '1C4560' }, line: { color: '1C4560' } });
    s.addText(h, { x: 1.1, y, w: 1.6, h: 0.95, fontFace: HEAD, fontSize: 20, bold: true, color: AMBER, valign: 'middle', margin: 0, isTextBox: true });
    s.addText(d, { x: 2.8, y, w: 9.5, h: 0.95, fontFace: BODY, fontSize: 16, color: WHITE, valign: 'middle', margin: 0, isTextBox: true });
  });
  s.addText([
    { text: 'Code, testbed, results, article: ', options: { color: 'C9D6E0' } }, repoRun({ bold: true, breakLine: true }),
    { text: 'Tools: Node.js, @openai/codex-security 0.12.1, hostapd format, LaTeX (IEEEtran, TikZ), PowerPoint', options: { color: 'C9D6E0' } }
  ], { x: 0.8, y: 6.0, w: 11.7, h: 0.85, fontFace: BODY, fontSize: 14, margin: 0, isTextBox: true });
  s.addNotes('الخلاصة: عملت Wireless pack وأداة wlint وجسر الاستيراد وتطبيق تجريبي بنسختين و8 اختبارات. النتائج: 11 مشكلة صاروا صفر، و10 هجمات انحظروا بعد الإصلاح، والنتائج انضافت جوا Codex Security. الخطوة الجاية: أشغل فحص الذكاء الاصطناعي مع الـ pack وبدونه لما تيجي الصلاحية، وأجرب على مشاريع حقيقية مثل OpenWrt وMagma. الكود والمقال كلهم على GitHub. شكرًا.');
}

const out = path.join(__dirname, 'Wireless-Security-Pack.pptx');
pres.writeFile({ fileName: out }).then(f => console.log('wrote', f));
