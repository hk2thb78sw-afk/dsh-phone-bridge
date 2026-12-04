// 桌面配对页、手机配对页，以及注入到 DSH 页面里的手机端样式/脚本。
// 全部是纯字符串模板，不引入任何前端依赖。

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

const BASE_STYLE = `
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100vh;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    background: #f6f7f9;
    color: #1b1c1f;
    padding: 24px 18px 48px;
  }
  @media (prefers-color-scheme: dark) {
    body { background: #141517; color: #e8e9eb; }
    .card { background: #1d1f23 !important; border-color: #2c2f35 !important; }
    .muted { color: #9aa0a8 !important; }
    .addr { background: #24272c !important; }
    input { background: #24272c !important; color: #e8e9eb !important; border-color: #33373d !important; }
  }
  .wrap { max-width: 560px; margin: 0 auto; }
  h1 { font-size: 20px; margin: 0 0 4px; letter-spacing: .2px; }
  .muted { color: #6b7280; font-size: 13px; line-height: 1.6; }
  .card {
    background: #fff;
    border: 1px solid #e5e7eb;
    border-radius: 16px;
    padding: 18px;
    margin-top: 16px;
  }
  .code {
    font-size: 44px;
    font-weight: 700;
    letter-spacing: 10px;
    font-variant-numeric: tabular-nums;
    margin: 6px 0 2px;
    text-align: center;
  }
  .addr {
    display: block;
    background: #f1f3f6;
    border-radius: 10px;
    padding: 10px 12px;
    margin-top: 8px;
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    font-size: 14px;
    word-break: break-all;
    color: inherit;
    text-decoration: none;
    cursor: pointer;
  }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .device { padding: 10px 0; border-top: 1px solid rgba(128,128,128,.18); font-size: 14px; }
  .device:first-child { border-top: 0; }
  .pill {
    display: inline-block;
    font-size: 12px;
    padding: 3px 9px;
    border-radius: 999px;
    background: #e8f5ec;
    color: #16794a;
  }
  button {
    font: inherit;
    border: 0;
    border-radius: 10px;
    padding: 10px 14px;
    background: #2563eb;
    color: #fff;
    cursor: pointer;
  }
  button.ghost { background: transparent; color: #b42318; padding: 6px 10px; }
  /* 刷新：主色胶囊 + 旋转图标 */
  button.refresh {
    margin-top: 12px;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 9px 24px;
    border-radius: 999px;
    background: #2563eb;
    color: #fff;
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 1px;
    transition: background .15s ease, transform .1s ease;
  }
  button.refresh:hover { background: #1d4ed8; }
  button.refresh:active { transform: scale(.97); }
  button.refresh .icon { width: 16px; height: 16px; }
  button.refresh.spinning .icon { animation: spin .55s ease; }
  @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

  /* 管理设备：描边胶囊 + 箭头 */
  button.manage {
    margin-top: 10px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 16px;
    border-radius: 999px;
    background: #fff;
    color: #2563eb;
    border: 1px solid rgba(37, 99, 235, .35);
    font-size: 13px;
    transition: background .15s ease, border-color .15s ease;
  }
  button.manage:hover { background: #f2f6ff; border-color: rgba(37, 99, 235, .6); }
  button.manage .chev { width: 14px; height: 14px; transition: transform .18s ease; }
  button.manage.open .chev { transform: rotate(90deg); }

  /* 手动输入用的地址：等宽、可点复制 */
  .addr-inline {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13px;
    color: #2563eb;
    cursor: pointer;
    border-bottom: 1px dashed rgba(37, 99, 235, .45);
    padding-bottom: 1px;
    transition: border-color .15s ease;
  }
  .addr-inline:hover { border-bottom-style: solid; border-color: #2563eb; }

  /* 设备列表 */
  .device {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 0;
    border-top: 1px solid rgba(128, 128, 128, .14);
  }
  .device:first-child { border-top: 0; padding-top: 4px; }
  .device .avatar {
    width: 36px;
    height: 36px;
    flex: 0 0 auto;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #5b8cff, #8a6bff);
    color: #fff;
    font-size: 15px;
    font-weight: 700;
  }
  .device-main { flex: 1; min-width: 0; }
  .device-name {
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .device-meta { color: #8b8f98; font-size: 12px; margin-top: 3px; }
  button.pill-revoke {
    flex: 0 0 auto;
    padding: 6px 14px;
    border-radius: 999px;
    background: #fff;
    color: #b42318;
    border: 1px solid rgba(180, 35, 24, .25);
    font-size: 12px;
    transition: background .15s ease, border-color .15s ease;
  }
  button.pill-revoke:hover { background: #fef2f2; border-color: rgba(180, 35, 24, .5); }
  .field { display: flex; gap: 10px; margin-top: 12px; }
  .qr { display: flex; justify-content: center; padding: 12px 0 4px; }
  .qr img { width: 220px; height: 220px; border-radius: 12px; background: #fff; padding: 8px; border: 1px solid rgba(128,128,128,.2); }
  select { appearance: none; }
  input {
    flex: 1;
    font: inherit;
    font-size: 22px;
    letter-spacing: 6px;
    text-align: center;
    padding: 12px;
    border-radius: 12px;
    border: 1px solid #d1d5db;
    background: #fff;
    color: inherit;
  }
  .error { color: #b42318; font-size: 14px; margin-top: 10px; min-height: 20px; }
  .ok { color: #16794a; }
`;

function shell(title, body, extraHead = '') {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f6f7f9">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%232563eb'/%3E%3Cpath d='M18 22h12a10 10 0 0 1 0 20H18zm6 6v8h6a4 4 0 0 0 0-8z' fill='white'/%3E%3C/svg%3E">
<title>${escapeHtml(title)}</title>
<style>${BASE_STYLE}</style>
${extraHead}
</head>
<body><div class="wrap">${body}</div></body>
</html>`;
}

export function machinesPage({ port }) {
  return shell(
    '我的电脑',
    `
    <h1>我的电脑</h1>
    <p class="muted">同一局域网里装了连接器的 DSH 电脑。点一台就能进去；第一次连的电脑会让你输入它屏幕上的配对码。</p>

    <div class="card">
      <div class="row"><strong>扫描结果</strong><button id="refresh">重新扫描</button></div>
      <div class="muted" id="status">正在扫描局域网…</div>
      <div id="list"></div>
    </div>

    <div class="card">
      <strong>手动添加</strong>
      <p class="muted" style="margin:6px 0 0">扫描不到时用（比如路由器开了客户端隔离）。填 IP 或 IP:端口。</p>
      <div class="field">
        <input id="address" placeholder="192.168.1.23" style="font-size:16px;letter-spacing:0;text-align:left">
        <button id="add">添加</button>
      </div>
    </div>

    <p class="muted">每台电脑第一次都要配对一次——这是浏览器的 cookie 按「主机+端口」隔离决定的，绕不过去。配对码在那台电脑上打开连接器页面就能看到。</p>
    <script>
      const MANUAL_KEY = 'dsh-phone-manual-machines';
      const listEl = document.getElementById('list');
      const statusEl = document.getElementById('status');
      const addressEl = document.getElementById('address');
      let found = [];

      function escapeHtml(value) {
        return String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      }

      function manualList() {
        try { return JSON.parse(localStorage.getItem(MANUAL_KEY) || '[]'); } catch { return []; }
      }
      function saveManual(list) { localStorage.setItem(MANUAL_KEY, JSON.stringify(list)); }

      function parseAddress(text) {
        const trimmed = String(text).trim().replace(/^https?:\\/\\//, '').replace(/\\/$/, '');
        const [address, port] = trimmed.split(':');
        return address ? { address, port: Number(port || ${port}) } : undefined;
      }

      function card(item) {
        const url = 'http://' + item.address + ':' + item.port + '/';
        const badge = item.self ? '<span class="pill">本机</span>' : (item.manual ? '<span class="pill" style="background:#eef2ff;color:#3730a3">手动</span>' : '');
        const remove = item.manual ? '<button class="ghost" data-remove="' + escapeHtml(item.address + ':' + item.port) + '">移除</button>' : '';
        return '<div class="device"><div class="row"><div><a href="' + url + '" style="color:inherit;text-decoration:none">' +
          '<div style="font-weight:600">' + escapeHtml(item.name || item.address) + '</div>' +
          '<div class="muted">' + escapeHtml(url) + '</div></a></div><div>' + badge + remove + '</div></div></div>';
      }

      function draw() {
        const manual = manualList().map((text) => {
          const parsed = parseAddress(text);
          return parsed ? { ...parsed, name: parsed.address, manual: true, self: false } : undefined;
        }).filter(Boolean);
        const known = new Set(found.map((item) => item.address + ':' + item.port));
        const extra = manual.filter((item) => !known.has(item.address + ':' + item.port));
        const all = [...found, ...extra];
        listEl.innerHTML = all.length
          ? all.map(card).join('')
          : '<p class="muted">没有扫描到其它电脑。确认那台也装了连接器并且没关。</p>';
      }

      async function render() {
        statusEl.textContent = '正在扫描局域网…';
        try {
          const response = await fetch('/__phone/scan', { cache: 'no-store' });
          const data = await response.json();
          found = data.machines || [];
          statusEl.textContent = '扫描了 ' + data.scanned + ' 个地址，找到 ' + found.length + ' 台';
        } catch (cause) {
          statusEl.textContent = '扫描失败';
        }
        draw();
      }

      document.getElementById('refresh').addEventListener('click', async () => {
        await fetch('/__phone/scan?refresh=1', { cache: 'no-store' });
        void render();
      });

      document.getElementById('add').addEventListener('click', () => {
        const parsed = parseAddress(addressEl.value);
        if (!parsed) { statusEl.textContent = '地址格式不对'; return; }
        const list = manualList();
        const text = parsed.address + ':' + parsed.port;
        if (!list.includes(text)) list.push(text);
        saveManual(list);
        addressEl.value = '';
        draw();
      });

      listEl.addEventListener('click', (event) => {
        const target = event.target?.dataset?.remove;
        if (!target) return;
        event.preventDefault();
        saveManual(manualList().filter((item) => item !== target));
        draw();
      });

      void render();
    </script>`,
  );
}

export function desktopPage({ port, upstreamPort, addresses }) {
  return shell(
    '连接器 · 配对',
    `
    <div style="text-align:center">
      <h1 style="margin-bottom:8px">扫码配对</h1>
      <p class="muted" style="text-align:center;margin-top:0">手机和电脑连到同一个 Wi-Fi，扫码或输入下面的配对码</p>

      <div class="card" style="text-align:center">
        <div class="qr" style="justify-content:center"><img id="qr" alt="配对二维码" width="220" height="220"></div>
        <div class="code" id="code" style="margin-top:8px">------</div>
        <div class="muted" id="ttl" style="text-align:center">正在读取…</div>
        <button id="rotate" class="refresh"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-2.49-6.01" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M20.5 4.2v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>刷新</button>
        <p class="muted" style="text-align:center;margin:10px 0 0">手机手动输入时用这个地址</p>
        <div style="text-align:center;margin-top:4px">
          ${addresses.length
            ? addresses.map((url) => { const shown = url.replace(/^https?:\/\//, ""); return `<span class="addr-inline" data-copy="${escapeHtml(shown)}">${escapeHtml(shown)}</span>`; }).join('<br>')
            : '<span class="muted">未检测到局域网地址</span>'}
        </div>
        <p class="muted" style="text-align:center;margin-bottom:0">扫码会自动带上配对码，也可以直接输入上面这 6 位数字</p>
      </div>

      <button id="manage" class="manage"><span id="manageLabel">管理已配对的设备</span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </div>

    <!-- 设备列表：默认收起，点上面的按钮展开 -->
    <div class="card" id="devicesCard" style="display:none">
      <div class="row"><strong>已配对的设备</strong><button class="pill-revoke" id="revoke-all">全部断开</button></div>
      <div id="devices"><p class="muted">还没有设备配对。</p></div>
    </div>

    <!-- 以下元素不显示，但脚本仍在用：保留它们避免报错 -->
    <div style="display:none">
      <span id="state"></span>
      <div id="upstream"></div>
      <select id="qrHost">
        ${addresses.map((url) => `<option value="${escapeHtml(url.replace(/^http:\/\//, ''))}">${escapeHtml(url)}</option>`).join('')}
      </select>
    </div>

    <script>
      const codeEl = document.getElementById('code');
      const ttlEl = document.getElementById('ttl');
      const stateEl = document.getElementById('state');
      const devicesEl = document.getElementById('devices');
      const upstreamEl = document.getElementById('upstream');
      const manageEl = document.getElementById('manage');
      const devicesCardEl = document.getElementById('devicesCard');
      let expiresAt = 0;
      let shownCode = '';
      let lastPoll = 0;
      const qrEl = document.getElementById('qr');
      const qrHostEl = document.getElementById('qrHost');

      function refreshQr() {
        const host = qrHostEl?.value || '';
        qrEl.src = '/__phone/qr.svg?host=' + encodeURIComponent(host) + '&ts=' + Date.now();
      }

      async function checkUpstream() {
        try {
          const response = await fetch('/__phone/health', { cache: 'no-store' });
          const data = await response.json();
          upstreamEl.innerHTML = data.ok
            ? '<span class="ok">●</span> 与 DSH 的连接正常'
            : '<span class="error">●</span> 连接异常：' + escapeHtml(data.error || '未知原因');
        } catch (cause) {
          upstreamEl.innerHTML = '<span class="error">●</span> 连接异常';
        }
      }

      function renderDevices(devices) {
        if (!devices.length) {
          devicesEl.innerHTML = '<p class="muted">还没有设备配对。</p>';
          return;
        }
        devicesEl.innerHTML = devices.map((device) =>
          '<div class="device">' +
            '<div class="avatar">' + escapeHtml(String(device.label || '?').slice(0, 1)) + '</div>' +
            '<div class="device-main">' +
              '<div class="device-name">' + escapeHtml(device.label) + '</div>' +
              '<div class="device-meta">最近使用 ' + new Date(device.lastSeenAt || device.createdAt).toLocaleString() + '</div>' +
            '</div>' +
            '<button class="pill-revoke" data-revoke="' + escapeHtml(device.id) + '">断开</button>' +
          '</div>'
        ).join('');
      }

      function escapeHtml(value) {
        return String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      }

      async function load() {
        const response = await fetch('/__phone/status', { cache: 'no-store' });
        const data = await response.json();
        codeEl.textContent = data.code;
        expiresAt = data.expiresAt;
        if (data.code !== shownCode) { shownCode = data.code; refreshQr(); }
        renderDevices(data.devices);
      }

      function tick() {
        if (!expiresAt) return;
        const left = Math.max(0, expiresAt - Date.now());
        const minutes = Math.floor(left / 60000);
        const seconds = Math.floor((left % 60000) / 1000);
        ttlEl.textContent = left > 0
          ? '有效期还剩 ' + minutes + ' 分 ' + String(seconds).padStart(2, '0') + ' 秒，用过即失效'
          : '已过期，正在换一个新的…';
        // 每 2 秒重新拉一次状态：配对成功后电脑会立刻换新码，
        // 不轮询的话页面要等旧码过期才知道，看起来就像“没刷新”。
        if (Date.now() - lastPoll > 2000) {
          lastPoll = Date.now();
          void load().catch(() => {});
        }
      }

      document.getElementById('rotate').addEventListener('click', async (event) => {
        const button = event.currentTarget;
        button.classList.remove('spinning');
        void button.offsetWidth;
        button.classList.add('spinning');
        setTimeout(() => button.classList.remove('spinning'), 600);
        const response = await fetch('/__phone/rotate', { method: 'POST' });
        const data = await response.json();
        codeEl.textContent = data.code;
        expiresAt = data.expiresAt;
        shownCode = data.code;
        refreshQr();
      });

      document.getElementById('revoke-all').addEventListener('click', async () => {
        const response = await fetch('/__phone/revoke', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id: '*' })
        });
        const data = await response.json();
        renderDevices(data.devices);
      });

      devicesEl.addEventListener('click', async (event) => {
        const id = event.target?.dataset?.revoke;
        if (!id) return;
        const response = await fetch('/__phone/revoke', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id })
        });
        const data = await response.json();
        renderDevices(data.devices);
      });

      document.addEventListener('click', async (event) => {
        const el = event.target?.closest?.('[data-copy]');
        if (!el) return;
        const value = el.dataset.copy;
        try { await navigator.clipboard.writeText(value); } catch {}
        const original = el.textContent;
        el.textContent = '已复制';
        setTimeout(() => { el.textContent = original; }, 900);
      });

      manageEl.addEventListener('click', () => {
        const open = devicesCardEl.style.display !== 'none';
        devicesCardEl.style.display = open ? 'none' : 'block';
        manageEl.classList.toggle('open', !open);
        const label = document.getElementById('manageLabel');
        if (label) label.textContent = open ? '管理已配对的设备' : '收起设备列表';
      });

      qrHostEl.addEventListener('change', refreshQr);
      void load().then(() => setInterval(tick, 1000));
      // 标签页切回前台时立刻刷新一次：后台标签的定时器会被浏览器节流，
      // 否则会出现「配对成功后页面还是旧码」的错觉。
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void tick();
      });
      void checkUpstream();
    </script>`,
  );
}

export function pairPage({ addresses }) {
  return shell(
    '连接到电脑',
    `
    <h1>连接到电脑</h1>
    <p class="muted">在电脑上打开 <strong>连接器</strong> 页面，把上面的 6 位配对码输进来。地址：${addresses
      .map((url) => `<span class="addr" style="display:inline-block">${escapeHtml(url)}</span>`)
      .join(' ') || '—'}</p>
    <div class="card">
      <div class="field">
        <input id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000">
        <button id="submit">连接</button>
      </div>
      <div class="error" id="error"></div>
      <p class="muted" style="margin:12px 0 0">配对码 5 分钟有效、用一次就作废。配对成功后这台手机长期免输。</p>
    </div>
    <p class="muted"><a href="/__phone/machines" style="color:inherit">查看局域网里的其它电脑 →</a></p>
    <script>
      const input = document.getElementById('code');
      const error = document.getElementById('error');
      const button = document.getElementById('submit');

      async function submit() {
        button.disabled = true;
        error.textContent = '';
        try {
          const response = await fetch('/__phone/pair', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ code: input.value })
          });
          const data = await response.json();
          if (!data.ok) {
            error.textContent = data.message || '配对失败';
            return;
          }
          location.replace('/');
        } catch (cause) {
          error.textContent = '连接失败，确认手机和电脑在同一个网络';
        } finally {
          button.disabled = false;
        }
      }

      button.addEventListener('click', submit);
      input.addEventListener('keydown', (event) => { if (event.key === 'Enter') submit(); });
      input.focus();
    </script>`,
  );
}

// 注入到 DSH 页面：只做手机端必须的适配，尽量不干扰桌面端。
const MOBILE_CSS = `
html { -webkit-text-size-adjust: 100%; touch-action: manipulation; }
body { overscroll-behavior-y: none; -webkit-tap-highlight-color: transparent; }
@media (max-width: 900px) {
  html[data-dsh-phone="1"] #root { min-width: 0 !important; width: 100% !important; }
  /* 手机上输入框字号小于 16px 时，聚焦会被浏览器强制放大 */
  html[data-dsh-phone="1"] textarea,
  html[data-dsh-phone="1"] input { font-size: 16px !important; }
}
`;

const MOBILE_SCRIPT = `
(() => {
  const root = document.documentElement;
  root.dataset.dshPhone = '1';
  const meta = document.querySelector('meta[name="theme-color"]') || document.createElement('meta');
  meta.setAttribute('name', 'theme-color');
  meta.setAttribute('content', matchMedia('(prefers-color-scheme: dark)').matches ? '#151517' : '#ffffff');
  document.head.appendChild(meta);

  // 采集浏览器侧的报错，写回电脑排查用（手机上没有控制台可看）。
  const post = (kind, msg, src, line) => {
    try {
      const params = new URLSearchParams({
        kind,
        msg: String(msg ?? '').slice(0, 2000),
        src: String(src ?? '').slice(0, 200),
        line: String(line ?? 0),
      });
      fetch('/__phone/log?' + params.toString(), { keepalive: true }).catch(() => {});
    } catch {
      // 忽略
    }
  };
  window.addEventListener('error', (event) => {
    post('error', event.message, event.filename, event.lineno);
  }, true);
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    post('reject', (reason && (reason.stack || reason.message)) || reason, '', 0);
  });
  const nativeError = console.error.bind(console);
  console.error = (...args) => {
    post('console', args.map((item) => String(item)).join(' '), '', 0);
    nativeError(...args);
  };
  post('boot',
    'secure=' + window.isSecureContext
    + ' subtle=' + (window.crypto && window.crypto.subtle ? 'yes' : 'no')
    + ' sw=' + ('serviceWorker' in navigator ? 'yes' : 'no')
    + ' ua=' + navigator.userAgent.slice(0, 90),
    location.href, 0);

  // ---- 接管「文件资源服务不可用」----
  // ArkWeb 里 DSH 的预览服务起不来，这里在面板上加一个按钮，直接跳 App 的原生文件页。
  const UNAVAILABLE = '文件资源服务不可用';
  let openButton;
  let refreshTimer;
  let lastState = '';

  const removeButton = () => {
    if (openButton) {
      openButton.remove();
      openButton = undefined;
    }
  };

  const findMarker = () => {
    const nodes = document.body ? document.body.getElementsByTagName('*') : [];
    for (const node of nodes) {
      if (node.children.length > 0) continue;
      if (!(node.textContent || '').includes(UNAVAILABLE)) continue;
      // 只认预览面板里的提示：聊天正文（markdown）里提到这句话不能算。
      if (node.closest('[class*="markdown"]')) continue;
      if (!node.closest('[class*="preview"], [class*="tabBody"], [class*="paneBody"]')) continue;
      // 只看真正可见的面板：切到别的 tab 后隐藏的内容不算。
      const box = node.getBoundingClientRect();
      if (box.width < 1 || box.height < 1) continue;
      if (box.bottom < 0 || box.top > window.innerHeight) continue;
      const style = window.getComputedStyle(node);
      if (style.visibility === 'hidden' || style.display === 'none') continue;
      return node;
    }
    return undefined;
  };

  const pathInScope = (scope) => {
    const text = scope.innerText || '';
    const isPath = (value) => {
      if (value.length < 4 || value === UNAVAILABLE) return false;
      if (value.includes('://')) return false;
      return /\.[A-Za-z0-9]{1,8}$/.test(value);
    };
    const lines = text.split(String.fromCharCode(10)).map((line) => line.trim());
    // 先找带目录的完整路径，再退回单纯的文件名（根目录下的文件）。
    for (const value of lines) {
      if (!value.includes('/') && !value.includes(String.fromCharCode(92))) continue;
      if (isPath(value)) return value;
    }
    for (const value of lines) {
      if (isPath(value)) return value;
    }
    return '';
  };

  const openFile = (path) => {
    try {
      if (window.JJSBridge && typeof window.JJSBridge.openFile === 'function') {
        window.JJSBridge.openFile(path);
        return;
      }
    } catch {
      // 退回到自定义 scheme
    }
    location.href = 'jjs-file://open?path=' + encodeURIComponent(path);
  };

  // 判断某个文件标签页是不是当前选中的那个；找不到标签栏时返回 undefined（不限制）。
  const isFileTabActive = (fileName) => {
    let tabs;
    try {
      tabs = document.querySelectorAll('[role="tab"]');
    } catch (error) {
      return undefined;
    }
    if (!tabs || tabs.length === 0) return undefined;
    for (const tab of tabs) {
      const text = (tab.textContent || '').trim();
      if (!text.includes(fileName)) continue;
      const selected = tab.getAttribute('aria-selected');
      if (selected === 'true') return true;
      if (selected === 'false') return false;
      const classes = typeof tab.className === 'string' ? tab.className : '';
      if (/active|selected|current/i.test(classes)) return true;
      return false;
    }
    return undefined;
  };

  // 一次性把 DOM 结构回传，便于分析标签页与面板的关系。
  let dumpedFor = '';
  const dumpDom = (marker, path) => {
    if (dumpedFor === path) return;
    dumpedFor = path;
    try {
      const tabs = Array.from(document.querySelectorAll('[role="tab"]')).slice(0, 6).map((tab) => ({
        t: (tab.textContent || '').trim().slice(0, 30),
        sel: tab.getAttribute('aria-selected'),
        cls: (typeof tab.className === 'string' ? tab.className : '').slice(0, 50),
      }));
      const chain = [];
      let node = marker;
      for (let i = 0; i < 8 && node && node !== document.body; i += 1) {
        const rect = node.getBoundingClientRect();
        chain.push({
          tag: node.tagName,
          role: node.getAttribute && node.getAttribute('role'),
          sel: node.getAttribute && node.getAttribute('aria-selected'),
          cls: (typeof node.className === 'string' ? node.className : '').slice(0, 60),
          y: Math.round(rect.top),
          h: Math.round(rect.height),
        });
        node = node.parentElement;
      }
      post('dom', JSON.stringify({ path, tabs, chain }), location.href, 0);
    } catch (error) {
      post('dom', 'dump failed: ' + String(error), location.href, 0);
    }
  };

  const refresh = () => {
    // 便宜的预判：整页都没有这句提示时直接收起按钮。
    if (!document.body || !(document.body.textContent || '').includes(UNAVAILABLE)) {
      removeButton();
      return;
    }
    const marker = findMarker();
    if (!marker) {
      removeButton();
      return;
    }
    let scope = marker;
    let path = '';
    for (let depth = 0; depth < 8 && scope; depth += 1) {
      path = pathInScope(scope);
      if (path) break;
      scope = scope.parentElement;
    }
    if (!path) {
      // 读不到路径时不要删按钮：DSH 重渲染会让路径行短暂离开作用域。
      if (!openButton && lastState !== 'nopath') {
        lastState = 'nopath';
        post('panel', 'marker without path', location.href, 0);
      }
      return;
    }
    if (lastState !== path) {
      lastState = path;
      post('panel', 'path ' + path, location.href, 0);
    }
    dumpDom(marker, path);
    const fileName = decodeURIComponent(path.split('/').pop() || '');
    const active = isFileTabActive(fileName);
    if (active === false) {
      removeButton();
      return;
    }
    if (openButton && openButton.isConnected && openButton.dataset.path === path) return;
    removeButton();
    openButton = document.createElement('button');
    openButton.textContent = '用 JJS Link 打开';
    openButton.dataset.path = path;
    // 直接塞进面板内部：面板可见时按钮才可见，关掉标签页按钮跟着消失。
    openButton.style.cssText = 'display:inline-block;margin:16px auto 8px;padding:10px 22px;'
      + 'border:0;border-radius:999px;background:#2563eb;color:#fff;font-size:15px;'
      + 'font-weight:500;box-shadow:0 6px 18px rgba(37,99,235,.35);font-family:inherit;';
    openButton.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      post('click', 'bridge=' + (window.JJSBridge ? 'yes' : 'no') + ' path=' + path, location.href, 0);
      openFile(path);
    }, true);
    const host = marker.parentElement || marker.parentNode;
    if (host) {
      host.insertBefore(openButton, marker.nextSibling);
    }
  };

  const observer = new MutationObserver(() => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refresh, 250);
  });

  // 脚本在 <head> 里执行时 document.body 还是 null，必须等 DOM 就绪。
  const startWatching = () => {
    post('panel', 'start bridge=' + (window.JJSBridge ? 'yes' : 'no'), location.href, 0);
    observer.observe(document.body, { childList: true, subtree: true });
    // 面板可能在布局完成前就出现，另外用定时器补扫，保证不会漏。
    setInterval(refresh, 900);
    setTimeout(refresh, 600);
  };
  if (document.body) {
    startWatching();
  } else {
    document.addEventListener('DOMContentLoaded', startWatching, { once: true });
  }
})();
`;

export function injectMobile(html) {
  const style = `<style id="dsh-phone-bridge">${MOBILE_CSS}</style>`;
  const script = `<script>${MOBILE_SCRIPT}</script>`;
  const snippet = `${style}${script}`;
  if (html.includes('</head>')) return html.replace('</head>', `${snippet}</head>`);
  return `${snippet}${html}`;
}
