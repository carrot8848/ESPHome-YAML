/**
 * 电量计量模块仪表盘（BL0906/BL0910，6/10/16/3x6 通道通用）
 *
 * 由 web_server 的 js_include 编译进固件（/0.js，ES module），离线可用。
 * 完全替换官方 v3 前端（<esp-app> 不加载即渲染为空）。
 *
 * 数据：GET /events (SSE) —— ping / state / log 事件
 * 控制：POST /switch/{名}/turn_on|turn_off、/button/{名}/press、/number/{名}/set?value=
 * 解析：分组名按 sorting_group 模式匹配；通道识别用「序数配对」（各类别分组内
 *       位次相同 = 同一通道，不依赖实体名，通道名可任意自定义）。
 * 语言：内建简体中文 / 繁體中文 / English 三语（顶栏按钮切换，选择存 localStorage，
 *       首次访问按浏览器语言自动选择）。
 */
'use strict';

/* ---------- 小工具 ---------- */
const $ = (s, r) => (r || document).querySelector(s);
const enc = encodeURIComponent;

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

const stripAnsi = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');
const DANGER_RE = /重启|恢复出厂|清空|清零|删除|格式化/;
const collator = new Intl.Collator('zh-Hans-CN', { numeric: true });

/* ---------- 多语言（简体 / 繁體 / English） ---------- */
const LANG_KEY = 'dch-lang';
const LANGS = ['zh-Hans', 'zh-Hant', 'en'];
const LANG_LABEL = { 'zh-Hans': '简', 'zh-Hant': '繁', en: 'EN' };

const I18N = {
  'zh-Hans': {
    title: '电量计量模块',
    connected: '已连接',
    offline: '离线（重连中…）',
    uptime: '运行 {0}',
    dayUnit: '天',
    loading: '正在连接设备…',
    themeToLight: '当前深色，点击切换浅色',
    themeToDark: '当前浅色，点击切换深色',
    langTitle: '切换语言（简 / 繁 / EN）',
    totalPower: '总功率',
    energyTotal: '累计电量',
    energyToday: '今日电量',
    energyYesterday: '昨日电量',
    energyWeek: '本周电量',
    energyMonth: '本月电量',
    energyYear: '今年电量',
    secCharts: '通道功率趋势',
    maintSummary: '维护与诊断',
    logsSummary: '运行日志',
    stToday: '今日',
    stYesterday: '昨日',
    stWeek: '本周',
    stMonth: '本月',
    stYear: '今年',
    stTotal: '累计',
    lblCurrent: '电流',
    lblPower: '功率',
    statusActive: '运行中',
    statusIdle: '空闲',
    calLabel: '校准状态',
    calCount: '{0}/{1} 已校准',
    collectingTrend: '采集趋势数据中…',
    collecting: '采集中…',
    peak: '峰值 {0} W',
    chartPower: '{0} 功率',
    panelOps: '操作',
    panelSettings: '设置与固件更新',
    panelParams: '参数设置',
    panelInfo: '信息',
    fwUpdate: '固件更新 (OTA)',
    uploadBtn: '上传',
    runBtn: '执行',
    sentBtn: '已发送',
    otaHint: '选择固件 .bin 文件，上传成功后设备自动重启',
    otaSelected: '已选择：{0}',
    otaUploading: '上传中 {0}%',
    otaSuccess: '上传成功，设备正在重启…',
    otaNoWeb: '设备固件未启用网页 OTA（yaml 需要 ota: - platform: web_server）',
    otaFailed: '更新失败：{0}',
    otaLost: '连接中断（设备可能已在重启，请稍后刷新页面）',
    confirmRun: '确认执行「{0}」？该操作会影响设备运行。',
    confirmIrrev: '确认执行「{0}」？该操作不可撤销。',
    cancelBtn: '取消',
    confirmBtn: '确认执行',
  },
  'zh-Hant': {
    title: '電量計量模組',
    connected: '已連線',
    offline: '離線（重新連線中…）',
    uptime: '運行 {0}',
    dayUnit: '天',
    loading: '正在連線裝置…',
    themeToLight: '目前深色，點擊切換淺色',
    themeToDark: '目前淺色，點擊切換深色',
    langTitle: '切換語言（簡 / 繁 / EN）',
    totalPower: '總功率',
    energyTotal: '累計電量',
    energyToday: '今日電量',
    energyYesterday: '昨日電量',
    energyWeek: '本週電量',
    energyMonth: '本月電量',
    energyYear: '今年電量',
    secCharts: '通道功率趨勢',
    maintSummary: '維護與診斷',
    logsSummary: '運行日誌',
    stToday: '今日',
    stYesterday: '昨日',
    stWeek: '本週',
    stMonth: '本月',
    stYear: '今年',
    stTotal: '累計',
    lblCurrent: '電流',
    lblPower: '功率',
    statusActive: '運行中',
    statusIdle: '空閒',
    calLabel: '校準狀態',
    calCount: '{0}/{1} 已校準',
    collectingTrend: '採集趨勢資料中…',
    collecting: '採集中…',
    peak: '峰值 {0} W',
    chartPower: '{0} 功率',
    panelOps: '操作',
    panelSettings: '設定與韌體更新',
    panelParams: '參數設定',
    panelInfo: '資訊',
    fwUpdate: '韌體更新 (OTA)',
    uploadBtn: '上傳',
    runBtn: '執行',
    sentBtn: '已發送',
    otaHint: '選擇韌體 .bin 檔案，上傳成功後裝置自動重新啟動',
    otaSelected: '已選擇：{0}',
    otaUploading: '上傳中 {0}%',
    otaSuccess: '上傳成功，裝置正在重新啟動…',
    otaNoWeb: '裝置韌體未啟用網頁 OTA（yaml 需要 ota: - platform: web_server）',
    otaFailed: '更新失敗：{0}',
    otaLost: '連線中斷（裝置可能正在重新啟動，請稍後重新整理頁面）',
    confirmRun: '確認執行「{0}」？該操作會影響裝置運行。',
    confirmIrrev: '確認執行「{0}」？該操作不可復原。',
    cancelBtn: '取消',
    confirmBtn: '確認執行',
  },
  en: {
    title: 'Energy Monitor',
    connected: 'Connected',
    offline: 'Offline (reconnecting…)',
    uptime: 'Uptime {0}',
    dayUnit: 'd',
    loading: 'Connecting to device…',
    themeToLight: 'Dark mode — click to switch to light',
    themeToDark: 'Light mode — click to switch to dark',
    langTitle: 'Switch language (简 / 繁 / EN)',
    totalPower: 'Total Power',
    energyTotal: 'Total Energy',
    energyToday: 'Today',
    energyYesterday: 'Yesterday',
    energyWeek: 'This Week',
    energyMonth: 'This Month',
    energyYear: 'This Year',
    secCharts: 'Channel Power Trend',
    maintSummary: 'Maintenance & Diagnostics',
    logsSummary: 'Logs',
    stToday: 'Today',
    stYesterday: 'Yesterday',
    stWeek: 'This Week',
    stMonth: 'This Month',
    stYear: 'This Year',
    stTotal: 'Total',
    lblCurrent: 'Current',
    lblPower: 'Power',
    statusActive: 'Active',
    statusIdle: 'Idle',
    calLabel: 'Calibration',
    calCount: '{0}/{1} calibrated',
    collectingTrend: 'Collecting trend data…',
    collecting: 'Collecting…',
    peak: 'Peak {0} W',
    chartPower: '{0} Power',
    panelOps: 'Actions',
    panelSettings: 'Settings & Firmware Update',
    panelParams: 'Parameters',
    panelInfo: 'Info',
    fwUpdate: 'Firmware Update (OTA)',
    uploadBtn: 'Upload',
    runBtn: 'Run',
    sentBtn: 'Sent',
    otaHint: 'Choose a firmware .bin file; the device restarts automatically after upload',
    otaSelected: 'Selected: {0}',
    otaUploading: 'Uploading {0}%',
    otaSuccess: 'Upload successful, device is restarting…',
    otaNoWeb: 'Web OTA is not enabled in device firmware (yaml needs ota: - platform: web_server)',
    otaFailed: 'Update failed: {0}',
    otaLost: 'Connection lost (device may be restarting — refresh the page shortly)',
    confirmRun: 'Run "{0}"? This will affect device operation.',
    confirmIrrev: 'Run "{0}"? This action cannot be undone.',
    cancelBtn: 'Cancel',
    confirmBtn: 'Confirm',
  },
};

function detectLang() {
  let saved = null;
  try { saved = localStorage.getItem(LANG_KEY); } catch { /* 忽略 */ }
  if (LANGS.includes(saved)) return saved;
  const nav = String((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
  if (/^zh-(tw|hk|mo)|^zh-hant/.test(nav)) return 'zh-Hant';
  if (/^zh/.test(nav)) return 'zh-Hans';
  return 'en';
}

let lang = detectLang();

function t(key, ...args) {
  const dict = I18N[lang] || I18N['zh-Hans'];
  const s = dict[key] != null ? dict[key] : (I18N['zh-Hans'][key] != null ? I18N['zh-Hans'][key] : key);
  return String(s).replace(/\{(\d+)\}/g, (m, i) => (args[+i] != null ? args[+i] : m));
}

/* 设备实体名来自 yaml（中文），按当前语言做显示级词条替换；用户自定义名称原样保留 */
const NAME_RULES = {
  'zh-Hant': [
    ['恢复出厂设置', '恢復出廠設定'],
    ['传感器更新间隔', '感測器更新間隔'],
    ['检查电量持久化数据', '檢查電量持久化資料'],
    ['检查电量统计数据', '檢查電量統計資料'],
    ['立即保存电量数据', '立即儲存電量資料'],
    ['清空电量信息', '清空電量資訊'],
    ['总电量', '總電量'],
    ['总功率', '總功率'],
    ['电量', '電量'],
    ['频率', '頻率'],
    ['温度', '溫度'],
    ['电压', '電壓'],
    ['电流', '電流'],
    ['本周', '本週'],
    ['校准', '校準'],
    ['重启', '重啟'],
    ['运行', '運行'],
    ['固件', '韌體'],
    ['诊断', '診斷'],
    ['信息', '資訊'],
    ['数据', '資料'],
    ['统计', '統計'],
    ['检查', '檢查'],
    ['保存', '儲存'],
    ['设置', '設定'],
    ['恢复', '恢復'],
    ['出厂', '出廠'],
    ['传感器', '感測器'],
    ['间隔', '間隔'],
  ],
  en: [
    ['恢复出厂设置', 'Factory Reset'],
    ['检查电量持久化数据', 'Check Persistence Data'],
    ['检查电量统计数据', 'Check Statistics Data'],
    ['立即保存电量数据', 'Save Energy Data Now'],
    ['清空电量信息', 'Clear Energy Data'],
    ['传感器更新间隔', 'Sensor Update Interval'],
    ['运行时间', 'Uptime'],
    ['校准状态', 'Calibration Status'],
    ['总电量', 'Total Energy'],
    ['总功率', 'Total Power'],
    ['电量', 'Energy'],
    ['频率', 'Frequency'],
    ['温度', 'Temperature'],
    ['电压', 'Voltage'],
    ['电流', 'Current'],
    ['功率', 'Power'],
    ['今日', 'Today'],
    ['昨日', 'Yesterday'],
    ['本周', 'This Week'],
    ['本月', 'This Month'],
    ['今年', 'This Year'],
    ['重启', 'Restart'],
    ['诊断', 'Diagnostics'],
  ],
};

function lname(s) {
  s = String(s == null ? '' : s);
  if (lang === 'zh-Hans') return s;
  if (lang === 'en') {
    s = s.replace(/(\d+)\s*-\s*(\d+)\s*通道/g, 'CH $1-$2 ')
      .replace(/(\d+)\s*通道/g, 'CH $1 ')
      .replace(/通道/g, 'CH ')
      .replace(/([0-9A-Za-z])(?=[一-鿿])/g, '$1 ')
      .replace(/([一-鿿])(?=[0-9A-Za-z])/g, '$1 ');
  }
  for (const [from, to] of NAME_RULES[lang] || []) s = s.split(from).join(to);
  return s.replace(/\s{2,}/g, ' ').trim();
}

function fmtUptime(sec) {
  sec = Math.max(0, Math.floor(sec));
  const d = Math.floor(sec / 86400);
  const h = String(Math.floor((sec % 86400) / 3600)).padStart(2, '0');
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return (d ? d + t('dayUnit') + ' ' : '') + h + ':' + m + ':' + s;
}

/* 去掉实体名前缀的节点名（如 "6-ch-mon-v3_2-prebuilt XXX" → "XXX"） */
function displayName(name) {
  const m = name.match(/^([\w-]+)\s+(.+)$/);
  return m && /[-_]/.test(m[1]) ? m[2] : name;
}

/* 把 state 字符串按 uom 拆成 数值 + 单位（"227.9 V" → v:"227.9", u:"V"） */
function splitState(e) {
  const s = e && e.state != null ? String(e.state) : '--';
  if (e && e.uom && s.endsWith(e.uom)) {
    return { v: s.slice(0, -e.uom.length).trim() || '--', u: e.uom };
  }
  return { v: s, u: '' };
}

/* 校准状态判断：仅精确的 Calibrated 视为已校准，其余状态一律红色警示 */
const isCalibrated = (e) =>
  /^calibrated$/i.test(String((e && (e.value ?? e.state)) ?? '').trim());
/* 全部校准状态实体（多芯片固件每颗芯片一个，按名称排序保证顺序稳定） */
const calibrationEnts = () =>
  [...ents.values()].filter((e) => /校准状态|Calibration Status/i.test(e.name)).sort(byName);

/* ---------- 运行状态 ---------- */
const ents = new Map();   // id -> 实体（SSE state 首包为完整定义，后续只有 value/state）
const history = [];       // 总功率历史（趋势线）
const chHist = new Map(); // 各通道功率历史：key -> 数组（趋势图）
const MAX_HISTORY = 240;
let meta = { title: null, uptime: null };
let online = false;
let lastPing = 0;
let rafPending = false;

/* ---------- 页面骨架 ---------- */
document.body.innerHTML = `
<div class="wrap">
  <header>
    <div>
      <h1 id="h-title"></h1>
      <div class="sub">
        <span class="dot" id="h-dot"></span>
        <span id="h-conn"></span>
        <span class="sep">·</span>
        <span id="h-uptime"></span>
      </div>
    </div>
    <div class="head-actions">
      <div class="head-badge" id="h-badge">ENERGY METER</div>
      <button class="lang-btn" id="h-lang" type="button"></button>
      <button class="theme-btn" id="h-theme" type="button"></button>
    </div>
  </header>
  <div class="card pad muted" id="loading"></div>
  <main id="main" hidden>
    <div class="chips" id="chips"></div>
    <section class="card hero">
      <div class="hero-top">
        <div class="hero-num">
          <div class="label" id="tp-label"></div>
          <div class="big"><span id="tp-v">--</span><span class="uom" id="tp-u"></span></div>
        </div>
        <div class="spark-box"><canvas id="spark"></canvas></div>
      </div>
      <div class="energy" id="energy"></div>
    </section>
    <section class="grid" id="channels"></section>
    <div class="sec-title" id="sec-charts"></div>
    <section class="charts" id="charts"></section>
    <details class="card fold">
      <summary id="sum-maint"></summary>
      <div class="fold-body" id="maint"></div>
    </details>
    <details class="card fold">
      <summary id="sum-logs"></summary>
      <div class="fold-body"><div class="logs" id="logs"></div></div>
    </details>
  </main>
</div>
<div id="modal" hidden>
  <div class="modal-card">
    <div id="modal-msg"></div>
    <div class="modal-btns">
      <button class="btn" id="modal-no"></button>
      <button class="btn danger" id="modal-yes"></button>
    </div>
  </div>
</div>`;

const refs = {};
['h-title', 'h-dot', 'h-conn', 'h-uptime', 'h-theme', 'h-lang', 'h-badge', 'loading', 'main', 'chips',
  'tp-v', 'tp-u', 'tp-label', 'spark', 'energy', 'channels', 'charts', 'maint', 'logs',
  'sec-charts', 'sum-maint', 'sum-logs',
  'modal', 'modal-msg', 'modal-yes', 'modal-no',
].forEach((id) => { refs[id] = document.getElementById(id); });

/* ---------- 明暗主题切换 ---------- */
const THEME_KEY = 'dch-scheme';
const SUN_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';

function applyScheme(s, save) {
  document.documentElement.dataset.scheme = s;
  if (save) { try { localStorage.setItem(THEME_KEY, s); } catch { /* 忽略 */ } }
  refs['h-theme'].innerHTML = s === 'dark' ? SUN_SVG : MOON_SVG;
  refs['h-theme'].title = s === 'dark' ? t('themeToLight') : t('themeToDark');
  schedule(); // canvas 颜色取自 CSS 变量，切主题后需重绘
}

refs['h-theme'].addEventListener('click', () => {
  applyScheme(document.documentElement.dataset.scheme === 'dark' ? 'light' : 'dark', true);
});

/* ---------- 语言切换 ---------- */
function applyLang() {
  document.documentElement.lang = lang;
  refs['h-title'].textContent = meta.title || t('title');
  document.title = meta.title || t('title');
  refs['h-lang'].textContent = LANG_LABEL[lang];
  refs['h-lang'].title = t('langTitle');
  refs.loading.textContent = t('loading');
  refs['sec-charts'].textContent = t('secCharts');
  refs['sum-maint'].textContent = t('maintSummary');
  refs['sum-logs'].textContent = t('logsSummary');
  refs['modal-no'].textContent = t('cancelBtn');
  refs['modal-yes'].textContent = t('confirmBtn');
  if (!refs['tp-label'].dataset.set) refs['tp-label'].textContent = t('totalPower');
  applyScheme(document.documentElement.dataset.scheme === 'light' ? 'light' : 'dark', false);
  refreshOta();
  renderConn();
  schedule();
}

refs['h-lang'].addEventListener('click', () => {
  lang = LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length];
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* 忽略 */ }
  applyLang();
});

/* 初始化：优先用上次记住的选择，否则跟随系统 */
(function initScheme() {
  let saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch { /* 忽略 */ }
  const sys = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  applyScheme(saved === 'light' || saved === 'dark' ? saved : sys, false);
})();

/* ---------- 实体查询 ---------- */
const byName = (a, b) => collator.compare(a.name, b.name);
/* 分组类别按组名模式匹配，兼容各固件的分组命名：
 * 6/10ch:「电流」「功率」「电量」「今日电量」…「6通道总和/10通道总和」
 * 16ch:  同上，总和为「通道总和」
 * 3x6ch: 按相分组「A相电流」「A相功率」「A相今日电量」…「各路总和」          */
const GRP = {
  sum: (g) => /总和$/.test(g),
  current: (g) => /电流$/.test(g),
  power: (g) => /功率$/.test(g),
  energy: (g) => /电量$/.test(g) && !/今日|昨日|本周|本月|今年/.test(g),
  today: (g) => /今日/.test(g),
  yesterday: (g) => /昨日/.test(g),
  week: (g) => /本周/.test(g),
  month: (g) => /本月/.test(g),
  year: (g) => /今年/.test(g),
};
const entsOf = (pred) =>
  [...ents.values()].filter((e) => pred(e.sorting_group || '')).sort(byName);
const inGroup = (g) => entsOf((x) => x === g);
/* ---------- 通道识别：序数配对（不依赖实体名，通道名可任意自定义） ----------
 * 首包到达顺序 = yaml 声明顺序；每通道的电流/功率/电量实体按通道次序声明，
 * 因此各类别分组内「位次相同」的实体属于同一通道。
 * （协议里没有 yaml 的实体 id，SSE 的 id = "domain/显示名"，显示名改了就变，不能用作锚点） */
const entsSeq = (pred) =>
  [...ents.values()].filter((e) => pred(e.sorting_group || '')).sort((a, b) => (a._seq || 0) - (b._seq || 0));
const chAt = (pred, i) => entsSeq(pred)[i] || null;
/* 通道卡片标题 = 电流实体名去掉 "1." 序号前缀和「电流A/电流」尾缀，剩下的就是用户定义的通道名 */
const channelLabel = (e) => {
  const base = String(e.name).replace(/^\d+\./, '').replace(/\s*电流[ABab]?$/, '').trim();
  return lname(base || String(e.name));
};
/* 通道卡片展示顺序：按标题自然排序（只影响显示顺序，不影响位次配对） */
function channelList() {
  return entsSeq(GRP.current)
    .map((e, i) => ({ e, i, label: channelLabel(e) }))
    .sort((a, b) => collator.compare(a.label, b.label));
}
/* 去掉实体名前缀的节点名和 "1." 式序号（"10-ch ... 1.10通道总功率" → "10通道总功率"） */
const cleanName = (name) => displayName(name).replace(/^\d+\./, '');

/* ---------- 维护面板名称清洗 ----------
 * 诊断类实体名常带设备名前缀，两种形态："10-ch-monitor-v33 IP Address"（带空格）
 * 和 "10-ch-monitor-v33重启"（直接拼中文）。前缀 = 含 -/_ 的首段 token，
 * 在诊断/其它组实体中出现 ≥2 次才认定，避免误伤 BL0906 这类有意义的芯片前缀。
 * 再去掉 "1." 序号，并把常见英文诊断名映射为当前语言。 */
const MAINT_NAME_MAP = {
  'zh-Hans': {
    'WiFi dB': 'WiFi 信号 (dB)',
    'WiFi Signal dB': 'WiFi 信号 (dBm)',
    'WiFi Percent': 'WiFi 信号 (%)',
    'WiFi Signal Percent': 'WiFi 信号 (%)',
    'Connected SSID': 'WiFi SSID',
    'Connected BSSID': 'WiFi BSSID',
    'IP Address': 'IP 地址',
    'Mac Wifi Address': 'MAC 地址',
    'DNS Address': 'DNS 服务器',
    'ESPHome Version': 'ESPHome 版本',
    'ESPHome Project Version': '固件版本',
    'Uptime Sensor': '运行时间',
    'Restart': '重启',
    'Factory Reset': '恢复出厂设置',
  },
  'zh-Hant': {
    'WiFi dB': 'WiFi 訊號 (dB)',
    'WiFi Signal dB': 'WiFi 訊號 (dBm)',
    'WiFi Percent': 'WiFi 訊號 (%)',
    'WiFi Signal Percent': 'WiFi 訊號 (%)',
    'Connected SSID': 'WiFi SSID',
    'Connected BSSID': 'WiFi BSSID',
    'IP Address': 'IP 位址',
    'Mac Wifi Address': 'MAC 位址',
    'DNS Address': 'DNS 伺服器',
    'ESPHome Version': 'ESPHome 版本',
    'ESPHome Project Version': '韌體版本',
    'Uptime Sensor': '運行時間',
    'Restart': '重啟',
    'Factory Reset': '恢復出廠設定',
  },
  en: {},
};
let maintPrefix = null; // null=未检测；检测在首次渲染时实体可能未收全，空结果需在后续渲染重试
function maintName(name) {
  if (!maintPrefix) {
    const tally = new Map();
    for (const e of ents.values()) {
      const g = e.sorting_group || '';
      if (!/^(系统)?诊断$/.test(g) && g !== '其它' && g !== 'Miscellaneous') continue;
      const m = String(e.name).match(/^([a-z0-9][a-z0-9]*[-_][\w-]*)(?=\s|[一-鿿])/i);
      if (m) tally.set(m[1], (tally.get(m[1]) || 0) + 1);
    }
    for (const [t, n] of tally) if (n >= 2 && t.length > (maintPrefix || '').length) maintPrefix = t;
    if (!maintPrefix) maintPrefix = '';
  }
  let s = displayName(name);
  if (maintPrefix) {
    s = s.replace(new RegExp('^' + maintPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s|[\\u4e00-\\u9fff])'), '');
  }
  s = s.replace(/^\s+/, '').replace(/^\d+\./, '');
  const map = MAINT_NAME_MAP[lang] || {};
  return map[s] || lname(s);
}
/* 瞬时型开关（重启/恢复出厂）：本质是动作不是状态，渲染成按钮 */
const MOMENTARY_RE = /重启|恢复出厂|restart|factory|reboot/i;

/* ---------- 确认弹窗 ---------- */
let modalResolve = null;
function confirmAction(msg) {
  return new Promise((res) => {
    modalResolve = res;
    refs['modal-msg'].textContent = msg;
    refs.modal.hidden = false;
  });
}
function closeModal(v) {
  refs.modal.hidden = true;
  if (modalResolve) { modalResolve(v); modalResolve = null; }
}
refs['modal-yes'].addEventListener('click', () => closeModal(true));
refs['modal-no'].addEventListener('click', () => closeModal(false));
refs.modal.addEventListener('click', (ev) => { if (ev.target === refs.modal) closeModal(false); });

/* ---------- 控制请求 ---------- */
function post(url) { return fetch(url, { method: 'POST' }).catch(() => {}); }

function onSwitchChange(ent, input) {
  const want = input.checked;
  const apply = () => post('/switch/' + enc(ent.name) + '/' + (want ? 'turn_on' : 'turn_off'));
  if (want && DANGER_RE.test(ent.name)) {
    input.checked = false; // 先回弹，确认后再置位
    confirmAction(t('confirmRun', maintName(ent.name))).then((ok) => {
      if (ok) { input.checked = true; apply(); }
    });
  } else {
    apply();
  }
}

function pressButton(ent, btn) {
  const run = () => {
    post('/button/' + enc(ent.name) + '/press');
    btn.disabled = true;
    btn.textContent = t('sentBtn');
    setTimeout(() => { btn.disabled = false; btn.textContent = t('runBtn'); }, 1200);
  };
  if (DANGER_RE.test(ent.name)) {
    confirmAction(t('confirmIrrev', maintName(ent.name))).then((ok) => { if (ok) run(); });
  } else {
    run();
  }
}

/* 瞬时型开关按按钮处理：turn_on 触发动作，设备执行后自动回位 */
function pressMomentary(ent, btn) {
  const run = () => {
    post('/switch/' + enc(ent.name) + '/turn_on');
    btn.disabled = true;
    btn.textContent = t('sentBtn');
    setTimeout(() => { btn.disabled = false; btn.textContent = t('runBtn'); }, 1200);
  };
  confirmAction(t('confirmRun', maintName(ent.name))).then((ok) => { if (ok) run(); });
}

/* ---------- 渲染 ---------- */
function schedule() {
  if (rafPending) return;
  rafPending = true;
  requestAnimationFrame(render);
}

function render() {
  rafPending = false;
  const has = ents.size > 0;
  refs.loading.hidden = has;
  refs.main.hidden = !has;
  if (!has) return;
  renderChips();
  renderHero();
  renderChannels();
  renderCharts();
  renderMaint();
  drawSpark();
}

function renderConn() {
  refs['h-dot'].classList.toggle('on', online);
  refs['h-conn'].textContent = online ? t('connected') : t('offline');
  refs['h-uptime'].textContent = t('uptime', meta.uptime != null ? fmtUptime(meta.uptime) : '--');
}

function renderChips() {
  const box = refs.chips;
  box.textContent = '';
  for (const e of inGroup('基础传感器')) {
    const chip = el('div', 'chip');
    chip.append(el('span', 'clabel', lname(displayName(e.name))));
    chip.append(el('b', null, String(e.state != null ? e.state : '--')));
    box.append(chip);
  }
  // 校准状态芯片（放在基础传感器之后）：未校准整块红色
  // 多芯片固件（16ch/3x6）有多个校准状态实体：显示「已校准数/总数」，全部通过才绿色
  const calibs = calibrationEnts();
  if (calibs.length === 1) {
    const ok = isCalibrated(calibs[0]);
    const chip = el('div', 'chip' + (ok ? '' : ' bad'));
    chip.append(el('span', 'clabel', t('calLabel')));
    chip.append(el('b', null, String(calibs[0].state != null ? calibs[0].state : '--')));
    box.append(chip);
  } else if (calibs.length > 1) {
    const okN = calibs.filter(isCalibrated).length;
    const chip = el('div', 'chip' + (okN === calibs.length ? '' : ' bad'));
    chip.append(el('span', 'clabel', t('calLabel')));
    chip.append(el('b', null, t('calCount', okN, calibs.length)));
    box.append(chip);
  }
}

function renderHero() {
  const sum = entsOf(GRP.sum);
  // 总功率：优先全局值（排除「1-10通道」这类分芯片区间命名的实体，16ch 固件会有多个）
  const allTP = sum.filter((e) => /总功率/.test(e.name));
  const tp = allTP.find((e) => !/\d+-\d+通道/.test(e.name)) || allTP[0] || null;
  const sp = tp ? splitState(tp) : { v: '--', u: '' };
  if (tp) {
    refs['tp-label'].dataset.set = '1';
    refs['tp-label'].textContent = lname(cleanName(tp.name));
  } else {
    delete refs['tp-label'].dataset.set;
    refs['tp-label'].textContent = t('totalPower');
  }
  refs['tp-v'].textContent = sp.v;
  refs['tp-u'].textContent = sp.u;

  const defs = [
    [t('energyTotal'), (n) => /总电量/.test(n) && !/今日|昨日|本周|本月|今年/.test(n)],
    [t('energyToday'), (n) => /今日/.test(n)],
    [t('energyYesterday'), (n) => /昨日/.test(n)],
    [t('energyWeek'), (n) => /本周/.test(n)],
    [t('energyMonth'), (n) => /本月/.test(n)],
    [t('energyYear'), (n) => /今年/.test(n)],
  ];
  const box = refs.energy;
  box.textContent = '';
  for (const [label, pred] of defs) {
    const e = sum.find((x) => pred(x.name));
    const item = el('div', 'eitem');
    item.append(el('span', 'elabel', label));
    item.append(el('b', null, e && e.state != null ? String(e.state) : '--'));
    box.append(item);
  }
}

function renderChannels() {
  const box = refs.channels;
  box.textContent = '';
  const chans = channelList();
  // 顶栏徽标：通道数确定后更新（6/10/16/3x6 通道固件共用同一份前端）
  if (chans.length) refs['h-badge'].textContent = chans.length + 'CH METER';
  for (const { e: cur, i, label } of chans) {
    const pow = chAt(GRP.power, i);
    const stats = [
      [t('stToday'), chAt(GRP.today, i)],
      [t('stYesterday'), chAt(GRP.yesterday, i)],
      [t('stWeek'), chAt(GRP.week, i)],
      [t('stMonth'), chAt(GRP.month, i)],
      [t('stYear'), chAt(GRP.year, i)],
      [t('stTotal'), chAt(GRP.energy, i)],
    ];
    // 有載判定：功率絕對值 > 0W 即為非空閒（正/反向功率都算運行中）
    const active = !!(pow && Math.abs(Number(pow.value)) > 0);

    const card = el('div', 'card ch' + (active ? ' active' : ''));
    const head = el('div', 'ch-head');
    head.append(el('span', null, label));
    head.append(el('span', 'badge' + (active ? ' on' : ''), t(active ? 'statusActive' : 'statusIdle')));

    const cell = (lab, e) => {
      const c = el('div', 'ch-cell');
      c.append(el('span', 'ch-clabel', lab));
      c.append(el('b', null, e && e.state != null ? String(e.state) : '--'));
      return c;
    };

    // 电流 / 功率 两格
    const top = el('div', 'ch-top');
    top.append(cell(t('lblCurrent'), cur), cell(t('lblPower'), pow));

    // 电量统计：今日/昨日/本周/本月/今年/累计 双列
    const grid = el('div', 'ch-stats');
    for (const [lab, e] of stats) grid.append(cell(lab, e));

    card.append(head, top, grid);
    box.append(card);
  }
}

// OTA 固件上传面板（持久 DOM：renderMaint 重复执行时保留文件选择/进度状态）
let otaPanelEl = null;
let otaState = { phase: 'idle', file: '', pct: 0, err: '' };

function otaMessage() {
  switch (otaState.phase) {
    case 'selected': return t('otaSelected', otaState.file);
    case 'uploading': return t('otaUploading', otaState.pct);
    case 'success': return t('otaSuccess');
    case 'noweb': return t('otaNoWeb');
    case 'error': return t('otaFailed', otaState.err);
    case 'lost': return t('otaLost');
    default: return t('otaHint');
  }
}

function refreshOta() {
  if (!otaPanelEl) return;
  const label = otaPanelEl.querySelector('.ota-block-label');
  const btn = otaPanelEl.querySelector('.ota-row button.btn');
  const msg = otaPanelEl.querySelector('.ota-msg');
  if (label) label.textContent = t('fwUpdate');
  if (btn) btn.textContent = t('uploadBtn');
  if (msg) msg.textContent = otaMessage();
}

function otaPanel() {
  if (otaPanelEl) { refreshOta(); return otaPanelEl; }
  const p = el('div', 'ota-block');
  p.append(el('div', 'ota-block-label', t('fwUpdate')));
  const row = el('div', 'ota-row');
  const file = el('input');
  file.type = 'file';
  file.accept = '.bin';
  const btn = el('button', 'btn', t('uploadBtn'));
  btn.disabled = !otaState.file;
  const bar = el('div', 'ota-bar');
  bar.append(el('i'));
  const msg = el('span', 'ota-msg');
  const syncMsg = () => { msg.textContent = otaMessage(); };
  const reset = (phase, err) => {
    otaState = { phase, file: otaState.file, pct: 0, err: err || '' };
    bar.firstChild.style.width = '0';
    bar.classList.remove('on');
    file.disabled = false;
    btn.disabled = !file.files.length;
    syncMsg();
  };
  file.addEventListener('change', () => {
    btn.disabled = !file.files.length;
    if (file.files.length) {
      otaState = { phase: 'selected', file: file.files[0].name, pct: 0, err: '' };
      syncMsg();
    } else {
      reset('idle');
    }
  });
  btn.addEventListener('click', () => {
    const f = file.files[0];
    if (!f) return;
    const fd = new FormData();
    fd.append('update', f, f.name);
    otaState = { phase: 'uploading', file: f.name, pct: 0, err: '' };
    bar.classList.add('on');
    btn.disabled = true;
    file.disabled = true;
    syncMsg();
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/update');
    xhr.upload.addEventListener('progress', (ev) => {
      if (!ev.lengthComputable) return;
      const pct = Math.round((ev.loaded / ev.total) * 100);
      bar.firstChild.style.width = pct + '%';
      if (otaState.phase === 'uploading') {
        otaState.pct = pct;
        syncMsg();
      }
    });
    xhr.addEventListener('load', () => {
      if (xhr.status === 200 && /successful/i.test(xhr.responseText)) {
        bar.firstChild.style.width = '100%';
        otaState = { phase: 'success', file: otaState.file, pct: 100, err: '' };
        file.disabled = false;
        btn.disabled = true;
        syncMsg();
      } else if (xhr.status === 404) {
        reset('noweb');
      } else {
        reset('error', xhr.responseText || 'HTTP ' + xhr.status);
      }
    });
    xhr.addEventListener('error', () => {
      // 设备写入成功会立刻重启并断开连接，多数"错误"其实是重启
      reset('lost');
    });
    xhr.send(fd);
  });
  row.append(file, btn);
  p.append(row, bar, msg);
  otaPanelEl = p;
  syncMsg();
  return p;
}

function renderMaint() {
  // 正在拖动滑条时跳过重建，避免打断操作（松手后下一次渲染会刷新）
  const active = document.activeElement;
  if (refs.maint.contains(active) && active.type === 'range') return;

  // 分组名兼容：诊断/系统诊断（3x6），其它/Miscellaneous
  const all = [
    ...entsOf((g) => /^(系统)?诊断$/.test(g)),
    ...entsOf((g) => /^(其它|Miscellaneous)$/.test(g)),
  ];
  const calibs = calibrationEnts();
  const switches = all.filter((e) => e.domain === 'switch');
  const buttons = all.filter((e) => e.domain === 'button');
  const numbers = all.filter((e) => e.domain === 'number');
  // 校准状态已在顶部芯片展示，信息区不再重复
  const infos = all.filter((e) => !['switch', 'button', 'number'].includes(e.domain) && !calibs.includes(e));

  const box = refs.maint;
  box.textContent = '';
  const panel = (label) => {
    const p = el('div', 'mpanel');
    p.append(el('div', 'mpanel-label', label));
    return p;
  };

  // 瞬时开关（重启/恢复出厂）按动作按钮渲染并排在最后；普通按钮按名称自然排序
  const momentary = switches.filter((e) => MOMENTARY_RE.test(e.name));
  const toggles = switches.filter((e) => !MOMENTARY_RE.test(e.name));
  const sortedButtons = [...buttons].sort((a, b) => collator.compare(a.name, b.name));

  if (toggles.length || buttons.length || momentary.length) {
    const p = panel(t('panelOps'));
    const grid = el('div', 'op-grid');
    for (const e of toggles) {
      const tile = el('div', 'mtile');
      tile.append(el('span', 'mtile-name', maintName(e.name)));
      const lab = el('label', 'sw');
      const input = el('input');
      input.type = 'checkbox';
      input.checked = !!e.value;
      input.addEventListener('change', () => onSwitchChange(e, input));
      lab.append(input, el('span', 'sw-t'));
      tile.append(lab);
      grid.append(tile);
    }
    for (const e of sortedButtons) {
      const tile = el('div', 'mtile');
      tile.append(el('span', 'mtile-name', maintName(e.name)));
      const btn = el('button', 'btn' + (DANGER_RE.test(e.name) ? ' warn' : ''), t('runBtn'));
      btn.addEventListener('click', () => pressButton(e, btn));
      tile.append(btn);
      grid.append(tile);
    }
    for (const e of momentary) {
      const tile = el('div', 'mtile');
      tile.append(el('span', 'mtile-name', maintName(e.name)));
      const btn = el('button', 'btn warn', t('runBtn'));
      btn.addEventListener('click', () => pressMomentary(e, btn));
      tile.append(btn);
      grid.append(tile);
    }
    p.append(grid);
    box.append(p);
  }

  // 设置 + 固件更新合并为一个面板（左滑条右上传，窄屏自动堆叠）
  // 左右列顶部各放一个小标签（样式一致），使两侧卡片行同线对齐
  const sp = panel(t('panelSettings'));
  const cols = el('div', 'set-grid');
  const left = el('div', 'set-col');
  left.append(el('div', 'ota-block-label', t('panelParams')));
  for (const e of numbers) {
    const row = el('div', 'mrow');
    row.append(el('span', 'mname', maintName(e.name)));
    const val = el('span', 'nval', String(e.state != null ? e.state : '--'));
    const min = Number(e.min_value ?? 0);
    const max = Number(e.max_value ?? 100);
    const input = el('input');
    input.type = 'range';
    input.min = min;
    input.max = max;
    input.step = Number(e.step ?? 1);
    input.value = Number(e.value ?? min);
    const show = () => { val.textContent = input.value + (e.uom ? ' ' + e.uom : ''); };
    input.addEventListener('input', show);
    input.addEventListener('change', () => {
      post('/number/' + enc(e.name) + '/set?value=' + input.value);
    });
    row.append(val, input);
    left.append(row);
  }
  cols.append(left, otaPanel());
  sp.append(cols);
  box.append(sp);

  if (infos.length) {
    const p = panel(t('panelInfo'));
    const grid = el('div', 'info-grid');
    for (const e of infos) {
      const tile = el('div', 'itile');
      tile.title = e.name;
      tile.append(el('span', 'itile-label', maintName(e.name)));
      tile.append(el('b', 'itile-val', String(e.state != null ? e.state : '--')));
      grid.append(tile);
    }
    p.append(grid);
    box.append(p);
  }
}

/* ---------- 趋势线（总功率 + 各通道共用） ---------- */
const fmtW = (v) => {
  const a = Math.abs(v);
  return a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : v.toFixed(2);
};

function drawLine(c, hist, opts = {}) {
  const w = c.clientWidth, h = c.clientHeight;
  if (!w || !h) return;
  const dpr = window.devicePixelRatio || 1;
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const cs = getComputedStyle(document.documentElement);
  const accent = cs.getPropertyValue('--accent').trim() || '#3ecf8e';
  const muted = cs.getPropertyValue('--muted').trim() || '#8fa0b3';

  if (hist.length < 2) {
    ctx.fillStyle = muted;
    ctx.font = '12px ' + cs.getPropertyValue('--font');
    ctx.textAlign = 'center';
    ctx.fillText(opts.placeholder || t('collectingTrend'), w / 2, h / 2 + 4);
    return;
  }

  const n = hist.length;
  const max = Math.max(...hist);
  const top = max > 0 ? max * 1.18 : 1;
  const padX = 2, padT = 14, padB = 3;
  const X = (i) => (i / (n - 1)) * (w - padX * 2) + padX;
  const Y = (v) => h - padB - (Math.min(v, top) / top) * (h - padT - padB);

  // 虚线网格（半程 + 峰值两条）
  if (opts.grid) {
    ctx.strokeStyle = cs.getPropertyValue('--border').trim() || 'rgba(255,255,255,.08)';
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 1;
    for (const f of [0.5, 1]) {
      const y = Y(top * f);
      ctx.beginPath();
      ctx.moveTo(padX, y);
      ctx.lineTo(w - padX, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  ctx.beginPath();
  hist.forEach((v, i) => {
    const x = X(i), y = Y(v);
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  });
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.lineTo(X(n - 1), h - padB);
  ctx.lineTo(X(0), h - padB);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, accent + '55');
  g.addColorStop(1, accent + '00');
  ctx.fillStyle = g;
  ctx.fill();

  // 峰值标注
  if (opts.peak) {
    ctx.fillStyle = muted;
    ctx.font = '11px ' + cs.getPropertyValue('--mono');
    ctx.textAlign = 'right';
    ctx.fillText(t('peak', fmtW(max)), w - 4, 11);
  }
}

function drawSpark() {
  drawLine(refs.spark, history, { peak: true, grid: true });
}

function renderCharts() {
  const box = refs.charts;
  box.textContent = '';
  for (const { i, label } of channelList()) {
    const pow = chAt(GRP.power, i);
    const hist = (pow && chHist.get(pow.id)) || [];
    const card = el('div', 'card cchart');
    const head = el('div', 'cc-head');
    head.append(el('span', 'cc-name', t('chartPower', label)));
    head.append(el('span', 'cc-val', pow && pow.state != null ? String(pow.state) : '--'));
    const cvbox = el('div', 'cc-box');
    const cv = el('canvas');
    cvbox.append(cv);
    card.append(head, cvbox);
    box.append(card);
    drawLine(cv, hist, { placeholder: t('collecting'), peak: true, grid: true });
  }
}

new ResizeObserver(() => drawSpark()).observe($('.spark-box'));
window.addEventListener('resize', schedule);

/* ---------- 日志 ---------- */
function onLog(ev) {
  const line = stripAnsi(ev.data);
  if (!line) return;
  const d = el('div', 'logline', line);
  if (/\[E\]/.test(line)) d.classList.add('e');
  else if (/\[W\]/.test(line)) d.classList.add('w');
  else if (/\[I\]/.test(line)) d.classList.add('i');
  else if (/\[D\]/.test(line)) d.classList.add('d');
  const nearBottom = refs.logs.scrollHeight - refs.logs.scrollTop - refs.logs.clientHeight < 48;
  refs.logs.append(d);
  while (refs.logs.childElementCount > 300) refs.logs.firstElementChild.remove();
  if (nearBottom) refs.logs.scrollTop = refs.logs.scrollHeight;
}

/* ---------- SSE ---------- */
let es = null;
function connect() {
  es = new EventSource('/events');

  es.addEventListener('open', () => {
    // 重连后设备会重发全量数据，先清空避免残留
    if (ents.size) { ents.clear(); history.length = 0; chHist.clear(); schedule(); }
    setOnline(true);
  });

  es.addEventListener('ping', (ev) => {
    let d;
    try { d = JSON.parse(ev.data); } catch { return; }
    if (d.title) {
      meta.title = d.title;
      refs['h-title'].textContent = d.title;
      document.title = d.title;
    }
    if (d.uptime != null) meta.uptime = d.uptime;
    lastPing = Date.now();
    setOnline(true);
  });

  es.addEventListener('state', (ev) => {
    let d;
    try { d = JSON.parse(ev.data); } catch { return; }
    const prev = ents.get(d.id);
    if (prev) {
      prev.value = d.value;
      prev.state = d.state;
    } else {
      d._seq = ents.size; // 首包到达顺序 = yaml 声明顺序，通道序数配对依据
      ents.set(d.id, d);
    }
    // 总功率进趋势缓冲（首包与更新包都算一个采样点；排除 16ch 分芯片的「1-10通道」区间实体）
    const grp = (d.sorting_group || (prev && prev.sorting_group)) || '';
    if (/总和$/.test(grp) && /总功率/.test(d.id) && !/\d+-\d+通道/.test(d.id)) {
      const v = Number(d.value);
      if (Number.isFinite(v)) {
        history.push(v);
        if (history.length > MAX_HISTORY) history.shift();
      }
    }
    // 各通道功率进各自的趋势缓冲（键 = 实体 id，不依赖通道名）
    if (GRP.power(grp)) {
      const v = Number(d.value);
      if (Number.isFinite(v)) {
        let arr = chHist.get(d.id);
        if (!arr) { arr = []; chHist.set(d.id, arr); }
        arr.push(v);
        if (arr.length > MAX_HISTORY) arr.shift();
      }
    }
    schedule();
  });

  es.addEventListener('log', onLog);
  es.addEventListener('error', () => setOnline(false));
}

function setOnline(v) {
  online = v;
  renderConn();
}

/* 心跳看门狗：ping 间隔约 5s，超过 15s 没有心跳视为离线 */
setInterval(() => {
  if (lastPing && Date.now() - lastPing > 15000) setOnline(false);
}, 3000);

/* 运行时间每秒自增，ping 会校正 */
setInterval(() => {
  if (online && meta.uptime != null) { meta.uptime++; renderConn(); }
}, 1000);

connect();
applyLang();
