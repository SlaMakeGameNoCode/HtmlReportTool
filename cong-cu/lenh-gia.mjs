// Các lệnh giả cho phép thử bộ cài (cong-cu/thu-cai-dat.mjs): claude, tailscale, systemctl, loginctl, kwriteconfig6, flatpak,
// và những lệnh chỉ cần ghi lại là đã được gọi (qdbus-qt6, kbuildsycoca6, update-desktop-database, xdg-open, trình duyệt, sudo).
// Phép thử đặt mỗi tên lệnh thành một file nhỏ trong PATH giả, file đó gọi:  node lenh-gia.mjs <tên lệnh> <tham số…>
//   env GIA   thư mục trạng thái của máy giả. Trong đó:
//     nhat-ky.jsonl   mỗi lần gọi một dòng { ten, ts, cfg }; cfg là biến CLAUDE_CONFIG_DIR của lần gọi (null khi không đặt)
//     kich-ban.json   phép thử viết: máy giả đang ở tình trạng nào (xem từng lệnh bên dưới)
//     funnel.json     cấu hình Funnel mà tailscale giả đang giữ;  systemd.json  dịch vụ doc-lab;  linger  "yes" khi đã bật
// Không lệnh nào ở đây đụng tới máy thật: mọi thứ nằm trong thư mục nhà giả (HOME) và thư mục GIA.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const [ten, ...ts] = process.argv.slice(2), GIA = process.env.GIA, NHA = process.env.HOME;
const docJSON = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const kb = docJSON(path.join(GIA, 'kich-ban.json')) || {};
fs.appendFileSync(path.join(GIA, 'nhat-ky.jsonl'), JSON.stringify({ ten, ts, cfg: process.env.CLAUDE_CONFIG_DIR ?? null }) + '\n');
const ra = (chu = '', ma = 0) => { process.stdout.write(chu); process.exit(ma); };
const loi = (chu, ma = 1) => { process.stderr.write(chu); process.exit(ma); };
const TEN_MAY = kb.ten ?? 'may-thu.mang-thu.ts.net';

if (ten === 'claude') {
  if (ts[0] !== 'mcp') ra('0.0.0 (Claude Code giả)\n');
  // Như lệnh thật: hồ sơ mặc định giữ cấu hình ở ~/.claude.json, hồ sơ khác ở <CLAUDE_CONFIG_DIR>/.claude.json; và file cấu hình
  // chưa có thì bị tạo ra ngay ở lần gọi đầu, kể cả khi chỉ hỏi. Nhờ vậy phép thử bắt được một lần hỏi thừa của --xem hay kiem.
  const tep = path.join(process.env.CLAUDE_CONFIG_DIR || NHA, '.claude.json'), c = docJSON(tep) || {}, luu = () => fs.writeFileSync(tep, JSON.stringify(c, null, 1) + '\n');
  if (!fs.existsSync(tep)) luu();
  const s = c.mcpServers?.['doc-lab'];
  if (ts[1] === 'get') {
    if (!s) loi('No MCP server named "doc-lab". Run `claude mcp add` to add one.\n');
    ra(`doc-lab:\n  Scope: User config (available in all your projects)\n  Status: ✔ Connected\n  Type: stdio\n  Command: ${s.command}\n  Args: ${s.args.join(' ')}\n  Environment:\n\nTo remove this server, run: claude mcp remove doc-lab -s user\n`);
  }
  if (ts[1] === 'add') {   // kb.claudeAddHong: lệnh add hỏng
    if (kb.claudeAddHong) loi('Error: could not write the configuration file\n');
    if (s) loi('MCP server doc-lab already exists in user config\n');
    const i = ts.indexOf('--');
    c.mcpServers = { ...c.mcpServers, 'doc-lab': { type: 'stdio', command: ts[i + 1], args: ts.slice(i + 2), env: {} } }; luu();
    ra(`Added stdio MCP server doc-lab with command: ${ts.slice(i + 1).join(' ')} to user config\n`);
  }
  if (ts[1] === 'remove') { if (!s) loi('No MCP server found with name: doc-lab\n'); delete c.mcpServers['doc-lab']; luu(); ra('Removed MCP server doc-lab from user config\n'); }
  loi(`claude giả: không biết lệnh "${ts.join(' ')}"\n`, 2);
}

if (ten === 'tailscale') {
  // kb.tailscale 'khong-chay': tailscaled không chạy. kb.trangThai: BackendState (mặc định Running). kb.quyen: các quyền của máy
  // (mặc định https và funnel). kb.funnel: lệnh `funnel --bg` làm gì: nối được (mặc định), 'chua-bat', 'can-quyen', 'hong'.
  const tepF = path.join(GIA, 'funnel.json'), quyen = kb.quyen || ['https', 'funnel'];
  if (ts[0] === 'status' && ts.includes('--json')) {
    if (kb.tailscale === 'khong-chay') loi("failed to connect to local tailscaled; it doesn't appear to be running (sudo systemctl start tailscaled ?)\n");
    ra(JSON.stringify({ Version: '1.104.7', BackendState: kb.trangThai || 'Running', Self: { DNSName: TEN_MAY && TEN_MAY + '.', Online: true, CapMap: Object.fromEntries(quyen.map(q => [q, null])) }, CertDomains: quyen.includes('https') ? [TEN_MAY] : null }, null, 2) + '\n');
  }
  if (ts[0] === 'funnel' && ts[1] === 'status') ra(JSON.stringify(docJSON(tepF), null, 2) + '\n');
  if (ts[0] === 'funnel' && ts[1] === '--bg') {
    if (kb.funnel === 'chua-bat') {   // như lệnh thật: in link để bật rồi đứng chờ người dùng bấm, tới khi bị dừng
      process.stdout.write('\nFunnel is not enabled on your tailnet.\nTo enable, visit:\n\n         https://login.tailscale.com/f/funnel?node=nGiaLapCNTRL\n\n');
      fs.writeFileSync(path.join(GIA, 'funnel-cho.pid'), String(process.pid));
      setInterval(() => {}, 1 << 30); await new Promise(() => {});
    }
    if (kb.funnel === 'can-quyen') loi(`Access denied: serve config denied\n\nUse 'sudo tailscale funnel --bg ${ts[2]}'.\nTo not require root, use 'sudo tailscale set --operator=$USER' once.\n`);
    if (kb.funnel === 'hong') loi('error: the serve config could not be saved\n');
    fs.writeFileSync(tepF, JSON.stringify({ TCP: { 443: { HTTPS: true } }, Web: { [`${TEN_MAY}:443`]: { Handlers: { '/': { Proxy: `http://127.0.0.1:${ts[2]}` } } } }, AllowFunnel: { [`${TEN_MAY}:443`]: true } }));
    ra(`Available on the internet:\n\nhttps://${TEN_MAY}/\n|-- proxy http://127.0.0.1:${ts[2]}\n\nFunnel started and running in the background.\nTo disable the proxy, run: tailscale funnel --https=443 off\n`);
  }
  loi(`tailscale giả: không biết lệnh "${ts.join(' ')}"\n`, 2);
}

if (ten === 'systemctl') {
  // Giữ trạng thái của dịch vụ doc-lab. "Bật" là chạy thật dòng ExecStart của file dịch vụ trong thư mục nhà giả, tách khỏi lệnh
  // này; "đang chạy" là tiến trình đó còn sống. kb.systemd === false: máy không có systemd của người dùng.
  // Chỉ biết những lệnh bộ cài được phép gọi: restart, stop, start thì hỏng với mã 2.
  if (ts[0] !== '--user') loi('systemctl giả: thiếu --user\n', 2);
  if (kb.systemd === false) loi('Failed to connect to user scope bus via local transport: No medium found\n');
  const tep = path.join(GIA, 'systemd.json'), tt = docJSON(tep) || { enabled: false, pid: 0 }, luu = () => fs.writeFileSync(tep, JSON.stringify(tt));
  const song = () => { if (!(tt.pid > 0)) return false; try { process.kill(tt.pid, 0); return true; } catch { return false; } };
  const [, lenh, ...con] = ts;
  if (lenh === 'show-environment') ra(`HOME=${NHA}\n`);
  if (lenh === 'is-active') song() ? ra('active\n') : ra('inactive\n', 3);
  if (lenh === 'is-enabled') tt.enabled ? ra('enabled\n') : ra('disabled\n', 1);
  if (lenh === 'daemon-reload') ra();
  if (lenh === 'enable') {
    const donVi = fs.existsSync(path.join(NHA, '.config/systemd/user/doc-lab.service')) && fs.readFileSync(path.join(NHA, '.config/systemd/user/doc-lab.service'), 'utf8');
    if (!donVi) loi('Failed to enable unit: Unit file doc-lab.service does not exist.\n');
    tt.enabled = true;
    if (con.includes('--now') && !song()) {
      const [mo, ...thamSo] = donVi.match(/^ExecStart=(.+)$/m)[1].replace(/%h/g, NHA).split(' ');
      const p = spawn(mo, thamSo, { detached: true, stdio: 'ignore' }); p.unref(); tt.pid = p.pid;
    }
    luu(); ra();
  }
  if (lenh === 'disable') { tt.enabled = false; if (con.includes('--now') && song()) process.kill(tt.pid); luu(); ra(); }
  loi(`systemctl giả: không biết lệnh "${ts.join(' ')}"\n`, 2);
}

if (ten === 'loginctl') {   // kb.linger: 'yes' hay 'no' lúc đầu (mặc định 'no'). kb.lingerDuoc === false: bật linger bị từ chối.
  const tep = path.join(GIA, 'linger');
  if (ts.includes('show-user')) ra((fs.existsSync(tep) ? fs.readFileSync(tep, 'utf8') : kb.linger || 'no') + '\n');
  if (ts.includes('enable-linger')) { if (kb.lingerDuoc === false) loi('Could not enable linger: Access denied\n'); fs.writeFileSync(tep, 'yes'); ra(); }
  loi(`loginctl giả: không biết lệnh "${ts.join(' ')}"\n`, 2);
}

if (ten === 'kwriteconfig6') {   // ghi một khoá vào file cấu hình KDE trong thư mục nhà giả, như lệnh thật: dấu \ thành \\, nhóm rỗng thì bỏ
  const lay = co => ts[ts.indexOf(co) + 1], tep = path.join(process.env.XDG_CONFIG_HOME || path.join(NHA, '.config'), lay('--file'));
  const nhom = new Map(); let dang = null;
  for (const d of (fs.existsSync(tep) ? fs.readFileSync(tep, 'utf8') : '').split('\n')) {
    const m = d.match(/^\[(.+)\]$/);
    if (m) { dang = m[1]; if (!nhom.has(dang)) nhom.set(dang, new Map()); } else if (dang && d.includes('=')) nhom.get(dang).set(d.slice(0, d.indexOf('=')), d.slice(d.indexOf('=') + 1));
  }
  if (!nhom.has(lay('--group'))) nhom.set(lay('--group'), new Map());
  if (ts.includes('--delete')) nhom.get(lay('--group')).delete(lay('--key')); else nhom.get(lay('--group')).set(lay('--key'), ts.at(-1).replace(/\\/g, '\\\\'));
  fs.mkdirSync(path.dirname(tep), { recursive: true });
  fs.writeFileSync(tep, [...nhom].filter(([, m]) => m.size).map(([n, m]) => `[${n}]\n${[...m].map(([k, v]) => `${k}=${v}`).join('\n')}\n`).join('\n'));
  ra();
}

if (ten === 'flatpak') process.exit(ts[0] === 'info' ? (kb.chromeFlatpak ? 0 : 1) : 0);   // kb.chromeFlatpak: máy có Chrome bản Flatpak
ra();   // các lệnh còn lại chỉ cần có mặt trong nhật ký
