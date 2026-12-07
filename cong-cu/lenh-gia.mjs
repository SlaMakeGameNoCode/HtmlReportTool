// Các lệnh giả cho phép thử bộ cài (cong-cu/thu-cai-dat.mjs): claude, tailscale, systemctl, loginctl, kwriteconfig6, flatpak,
// và những lệnh chỉ cần ghi lại là đã được gọi (qdbus-qt6, kbuildsycoca6, update-desktop-database, xdg-open, trình duyệt, sudo).
// Phép thử đặt mỗi tên lệnh thành một file nhỏ trong PATH giả, file đó gọi:  node lenh-gia.mjs <tên lệnh> <tham số…>
//   env GIA   thư mục trạng thái của máy giả. Trong đó:
//     nhat-ky.jsonl   mỗi lần gọi một dòng { ten, ts, cfg }; cfg là biến CLAUDE_CONFIG_DIR của lần gọi (null khi không đặt)
//     kich-ban.json   phép thử viết: máy giả đang ở tình trạng nào (xem từng lệnh bên dưới)
//     funnel.json     cấu hình Funnel mà tailscale giả đang giữ;  systemd.json  dịch vụ doc-lab;  linger  "yes" khi đã bật
// Phép thử nhiều máy (cong-cu/thu-nhieu-may.mjs) dùng thêm: tailscale ip -4, tailscale whois --json <địa chỉ>, danh sách máy
// trong tailscale status --json, và firewall-cmd. Ở đó các địa chỉ 127.0.0.x đóng vai địa chỉ Tailscale của từng máy.
// Phép thử máy phụ Windows (cong-cu/thu-windows.mjs) dùng thêm: whoami, icacls và netsh (chỉ khi giả lập Windows trên Linux; trên Windows thật thì
// các lệnh thật của Windows được dùng), và cmd, powershell, pwsh, là những lệnh bộ cài và app không bao giờ được chạy. Trên Windows một
// lệnh giả là một bản node.exe mang tên lệnh, và cong-cu/gia-win.cjs chuyển lời gọi sang file này.
// Không lệnh nào ở đây đụng tới máy thật: mọi thứ nằm trong thư mục nhà giả (HOME) và thư mục GIA.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const [ten, ...ts] = process.argv.slice(2), GIA = process.env.GIA, NHA = process.env.HOME || process.env.USERPROFILE;   // Windows: thư mục nhà nằm ở biến USERPROFILE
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
  // kb.ip: địa chỉ Tailscale của máy này (mặc định 127.0.0.2; '' là máy không có địa chỉ IPv4). kb.may: các máy khác trong mạng, [{ id, ten, os, ip, online, dns }];
  // `ten` là tên máy tự đặt (HostName), `dns` là tên Tailscale cấp cho nó trong mạng khi tên đó khác (hai máy trùng HostName thì máy đến sau có tên trong mạng khác).
  // kb.whois: { <địa chỉ>: { id, ten, os, taiKhoan } } là máy đứng sau từng địa chỉ; kb.whoisHong: lệnh whois hỏng.
  const tepF = path.join(GIA, 'funnel.json'), quyen = kb.quyen || ['https', 'funnel'], KHONG_CHAY = "failed to connect to local tailscaled; it doesn't appear to be running (sudo systemctl start tailscaled ?)\n";
  // `dnsDay`: tên đầy đủ của một máy thuộc mạng khác được chia sẻ sang (nhãn đầu của nó có thể trùng với một máy trong mạng này). `id` bỏ trống: Tailscale không nêu mã của máy đó.
  const MANG = TEN_MAY.split('.').slice(1).join('.'), may1 = m => ({ ID: m.id, HostName: m.ten, DNSName: m.dnsDay ? `${m.dnsDay}.` : `${m.dns || m.ten}.${MANG}.`, OS: m.os || 'linux', TailscaleIPs: [m.ip, 'fd7a:115c:a1e0::1'], Online: m.online !== false });
  if (ts[0] === 'status' && ts.includes('--json')) {
    if (kb.tailscale === 'khong-chay') loi(KHONG_CHAY);
    ra(JSON.stringify({ Version: '1.104.7', BackendState: kb.trangThai || 'Running', Self: { ...may1({ id: 'nMayNayCNTRL', ten: TEN_MAY.split('.')[0], ip: kb.ip ?? '127.0.0.2' }), DNSName: TEN_MAY && TEN_MAY + '.', CapMap: Object.fromEntries(quyen.map(q => [q, null])) }, CertDomains: quyen.includes('https') ? [TEN_MAY] : null,
      Peer: Object.fromEntries((kb.may || []).map((m, i) => [`nodekey:${i}`, may1(m)])) }, null, 2) + '\n');
  }
  if (ts[0] === 'ip') { if (kb.tailscale === 'khong-chay') loi(KHONG_CHAY); ra(`${kb.ip || '127.0.0.2'}\n`); }
  if (ts[0] === 'whois') {
    const m = (kb.whois || {})[ts.at(-1)];
    if (kb.tailscale === 'khong-chay') loi(KHONG_CHAY);
    if (kb.whoisHong || !m) loi('peer not found\n');
    ra(JSON.stringify({ Node: { ID: 1, StableID: m.id, Name: `${m.ten}.${MANG}.`, User: 1, Addresses: [`${ts.at(-1)}/32`], Hostinfo: { OS: m.os || 'linux', Hostname: m.ten }, ComputedName: m.ten }, UserProfile: { ID: 1, LoginName: m.taiKhoan || 'chu@thu.example', DisplayName: 'Chủ dự án' }, CapMap: null }, null, 2) + '\n');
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

if (ten === 'firewall-cmd') {   // kb.tuongLua: { vung: tên vùng mặc định, cong: các cổng đang mở, ví dụ ['1025-65535/tcp'] }. Chỉ biết các lệnh đọc.
  const t = kb.tuongLua || { vung: 'public', cong: [] }, lay = d => (ts.find(x => x.startsWith(d)) || '').slice(d.length);
  if (ts.includes('--state')) ra('running\n');
  if (ts.includes('--get-default-zone')) ra(`${t.vung}\n`);
  if (lay('--get-zone-of-interface=')) t.vungTailscale ? ra(`${t.vungTailscale}\n`) : loi('no zone\n', 2);
  if (lay('--query-port=')) {
    const [c, kieu] = lay('--query-port=').split('/'), mo = t.cong.some(x => { const [kh, k] = x.split('/'), [a, b = a] = kh.split('-').map(Number); return k === kieu && +c >= a && +c <= b; });
    mo ? ra('yes\n') : ra('no\n', 1);
  }
  loi(`firewall-cmd giả: không biết lệnh "${ts.join(' ')}"\n`, 2);
}
// Người dùng giả của máy Windows giả lập: lệnh whoami /user /fo csv /nh in ra tên và mã (SID) của người đang chạy. kb.sid: mã khác
// (mã kết thúc bằng -500 là tài khoản Administrator có sẵn của máy, thứ danh sách quyền viết thành "LA"). kb.whoami 'hong': lệnh hỏng.
const SID_GIA = kb.sid || 'S-1-5-21-1004336348-1177238915-682003330-1001';
if (ten === 'whoami' && kb.whoami === 'hong') loi('whoami giả: không làm được\n');
if (ten === 'whoami') ra(`"may-thu\\nguoi-dung","${SID_GIA}"\r\n`);
if (ten === 'icacls') {
  // Danh sách quyền của từng file, nhớ theo số inode trong GIA/quyen.json: đổi tên file thì danh sách đi theo, như trên Windows. File chưa
  // có danh sách riêng thì thừa hưởng của thư mục: kb.quyenThuMuc (mặc định: SYSTEM, nhóm Administrators và chính người dùng, như trong
  // thư mục nhà). kb.icacls 'hong': lệnh hỏng; 'khong-chot': lệnh chốt quyền chạy mà không đổi được gì. Mỗi lần chốt được ghi vào
  // GIA/chot.jsonl kèm số byte file đang có lúc đó: phép thử xem rằng file được chốt lúc còn rỗng, trước khi khoá được ghi vào.
  const tep = path.join(GIA, 'quyen.json'), q = docJSON(tep) || {}, khoa = String(fs.statSync(ts[0], { throwIfNoEntry: false })?.ino ?? 'khong-co');
  if (kb.icacls === 'hong' || khoa === 'khong-co') loi('icacls giả: không làm được\n');
  if (ts[1] === '/save') {   // như lệnh thật: tên file rồi danh sách quyền viết theo SDDL, bằng UTF-16
    fs.writeFileSync(ts[2], Buffer.from(`\ufeff${path.basename(ts[0])}\r\n${q[khoa] || kb.quyenThuMuc || `D:AI(A;ID;FA;;;SY)(A;ID;FA;;;BA)(A;ID;FA;;;${SID_GIA})`}\r\n`, 'utf16le'));
    ra('Successfully processed 1 files; Failed processing 0 files\n');
  }
  if (ts.includes('/inheritance:r')) {
    fs.appendFileSync(path.join(GIA, 'chot.jsonl'), JSON.stringify({ tep: path.basename(ts[0]), byte: fs.statSync(ts[0]).size, ts: ts.slice(1) }) + '\n');
    if (kb.icacls !== 'khong-chot') { q[khoa] = `D:P${ts.filter(x => x.startsWith('*')).map(x => `(A;;FA;;;${x.slice(1).replace(/:F$/, '')})`).join('')}`; fs.writeFileSync(tep, JSON.stringify(q)); }
    ra('processed file\nSuccessfully processed 1 files; Failed processing 0 files\n');
  }
  loi(`icacls giả: không biết lệnh "${ts.join(' ')}"\n`, 2);
}
// netsh advfirewall firewall show rule name=<tên>: luật tường lửa đó có chưa. kb.netsh 'khong': chưa có (mã 1, như lệnh thật).
if (ten === 'netsh') kb.netsh === 'khong' ? loi('No rules match the specified criteria.\n') : ra(`Rule Name: ${(ts.find(t => t.startsWith('name=')) || '').slice(5)}\nEnabled: Yes\nOk.\n`);
// Bộ cài và app không bao giờ được chạy một shell: lần gọi đã nằm trong nhật ký, và lệnh hỏng.
if (['cmd', 'powershell', 'pwsh'].includes(ten)) loi(`${ten} giả: không được chạy shell\n`, 9);
ra();   // các lệnh còn lại chỉ cần có mặt trong nhật ký
