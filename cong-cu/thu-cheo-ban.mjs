// Thử chéo bản: máy chính chạy mã của một thư mục, một máy phụ Linux cài bằng mã của một thư mục khác. Hai bản của app phải làm việc
// được với nhau, vì máy chính và các máy phụ không được cập nhật cùng một lúc.
//   node cong-cu/thu-cheo-ban.mjs <thư mục mã của máy chính> <thư mục mã của máy phụ>
// Ví dụ, bản 0.4.2 với bản đang làm, theo cả hai chiều:
//   mkdir -p ~/DataRam/doc-lab-thu/ban-cu && git archive e309a44 | tar -x -C ~/DataRam/doc-lab-thu/ban-cu
//   node cong-cu/thu-cheo-ban.mjs ~/DataRam/doc-lab-thu/ban-cu .   rồi   node cong-cu/thu-cheo-ban.mjs . ~/DataRam/doc-lab-thu/ban-cu
// Bộ này không nằm trong cong-cu/thu.mjs: nó cần mã của một bản khác. Nó dùng máy giả và lệnh giả của bản đang làm (cong-cu/chung.mjs,
// cong-cu/lenh-gia.mjs), cùng các cổng của bộ nhiều máy: 8171 (máy chủ), 8172 (cửa), 8179. Chạy trên Linux.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import * as C from './chung.mjs';
const [CHINH_MA, PHU_MA] = process.argv.slice(2).map(d => path.resolve(d));
const coMa = d => !!d && fs.existsSync(path.join(d, 'app/store.mjs')) && fs.existsSync(path.join(d, 'cai-dat.mjs'));
if (process.platform !== 'linux' || !coMa(CHINH_MA) || !coMa(PHU_MA)) { console.log('Cách gọi (trên Linux): node cong-cu/thu-cheo-ban.mjs <thư mục mã của máy chính> <thư mục mã của máy phụ>'); process.exit(2); }
const banCua = d => fs.readFileSync(path.join(d, 'app/store.mjs'), 'utf8').match(/VERSION = '([^']+)'/)[1], BAN_CHINH = banCua(CHINH_MA), BAN_PHU = banCua(PHU_MA);
const { kiem, ket } = C.soThu(`chéo bản: máy chính ${BAN_CHINH}, máy phụ ${BAN_PHU}`);
const goc = path.join(C.THU, 'cheo-ban'), CONG = 8171, CUA = 8172, IP = '127.0.0.2', IP_A = '127.0.0.3', enc = encodeURIComponent;
fs.rmSync(goc, { recursive: true, force: true });
const byte = f => { try { return fs.readFileSync(f); } catch { return Buffer.alloc(0); } }, dj = f => { try { return JSON.parse(byte(f).toString('utf8')) ?? {}; } catch { return {}; } };
const dong = r => r.ra.trimEnd().split('\n'), bam = b => crypto.createHash('sha256').update(b).digest('hex');
const MAY_A = { id: 'nMayA11CNTRL', ten: 'may-a', os: 'linux', taiKhoan: 'chu@thu.example' }, CHINH = { id: 'nChinh00CNTRL', ten: 'may-chinh', os: 'linux', ip: IP };
const chinh = C.mayGia(path.join(goc, 'chinh'), ['tailscale'], { DOCLAB_PORT: String(CONG), DOCLAB_MAY_PORT: String(CUA), DOCLAB_DATA: path.join(goc, 'chinh', 'du-lieu'), DOCLAB_ROOTS: path.join(goc, 'chinh', 'nha') });
chinh.kichBan({ ten: 'may-chinh.mang-thu.ts.net', ip: IP, whois: { [IP_A]: MAY_A } });
const mt = { env: chinh.env, url: `http://127.0.0.1:${CONG}/` }, DU_LIEU = chinh.env.DOCLAB_DATA;
let mc = null, nhatKy = '';
const batMC = async () => { mc = spawn(process.execPath, [path.join(CHINH_MA, 'app/server.mjs')], { env: chinh.env, stdio: ['ignore', 'pipe', 'pipe'] }); mc.stdout.on('data', d => { nhatKy += d; }); mc.stderr.on('data', d => { nhatKy += d; }); await C.cho(() => fetch(mt.url + 'api/status', { headers: { 'X-DocLab': '1' } }).then(r => r.ok, () => false), 8000, 'máy chính trả lời'); };
const tatMC = () => new Promise(x => { if (!mc || mc.exitCode !== null) return x(); mc.on('close', x); mc.kill(); });
process.on('uncaughtException', async e => { console.log(`  HỎNG: dừng giữa chừng → ${e?.stack || e}`); await tatMC(); process.exit(1); });
const quan = async than => { const r = await C.api(mt, 'api/may', { method: than ? 'POST' : 'GET', ...(than ? { body: JSON.stringify(than) } : {}) }); return { ma: r.status, j: await r.json().catch(() => ({})) }; };
const m = C.mayGia(path.join(goc, 'may-a'), ['tailscale', 'claude', 'xdg-open', 'sudo', 'systemctl', 'loginctl', 'firewall-cmd'], { DOCLAB_PORT: '8179', DOCLAB_MAY_PORT: String(CUA) });
m.kichBan({ ten: 'may-a.mang-thu.ts.net', ip: IP_A, may: [CHINH, { id: 'nKhac99CNTRL', ten: 'may-khac', os: 'windows', ip: '127.0.0.8' }] });
const duAn = path.join(m.nha, 'dự án chéo'), duLieu = path.join(m.nha, '.doc-lab'), LENH = path.join(m.nha, '.local/bin/doc-lab');
fs.mkdirSync(duAn, { recursive: true }); fs.mkdirSync(path.join(m.nha, '.claude')); fs.writeFileSync(path.join(m.nha, '.claude.json'), '{}\n');
const cai = ts => C.chay(process.execPath, [path.join(PHU_MA, 'cai-dat.mjs'), ...ts], m.env, '', 120000), dl = ts => C.chay(LENH, ts, m.env, '', 60000);
const goi = async (cc, ts = {}) => { const r = await dl(['goi', cc, JSON.stringify(ts)]); let kq = null; try { kq = JSON.parse(r.ra); } catch { kq = r.ra.trim() || null; } return { ...r, kq }; };
const banSao = () => { const g = path.join(DU_LIEU, 'may', bam(MAY_A.id).slice(0, 16)); let ds = []; try { ds = fs.readdirSync(g); } catch { /* chưa có */ } return path.join(g, ds.find(d => dj(path.join(g, d, 'may.json')).duong === duAn) || 'chua-co'); };
const tepP = (v, t) => path.join(duAn, 'docs/trang', v, t), tepC = (v, t) => path.join(banSao(), 'docs/trang', v, t), giong = (v, t) => byte(tepP(v, t)).length > 0 && byte(tepP(v, t)).equals(byte(tepC(v, t)));

await batMC();
let r = await (await C.api(mt, 'api/status')).json(), x, x2;
kiem(`máy chính chạy bản ${BAN_CHINH}, như file của nó ghi`, r.version === BAN_CHINH, r.version);
x = await quan({ bat: true }); r = await cai(['noi', 'may-chinh']);
kiem('noi: phần công cụ cài xong, máy xin vào và chờ (mã 24); máy chính ghi lời xin', x.ma === 200 && r.ma === 24 && (await quan()).j.waiting?.[0]?.name === 'may-a', r.ra + r.loi);
x = await quan({ cho: 'may-a' }); r = await cai(['noi', 'may-chinh']); x2 = await cai(['kiem']);
kiem(`được nhận rồi chạy lại: mã 0, "Đã cài máy phụ DOC.LAB ${BAN_PHU}"; kiem: mã 0`, x.ma === 200 && r.ma === 0 && dong(r).some(d => d.startsWith(`Đã cài máy phụ DOC.LAB ${BAN_PHU}. `)) && x2.ma === 0 && dong(x2).at(-1) === `Bản cài máy phụ DOC.LAB ${BAN_PHU} đủ và chạy được.`, r.ra + r.loi + x2.ra + x2.loi);
const V = 'chon-mau-nut';
r = await goi('create_round', { project: duAn, job_title: 'Chọn màu nút', content: C.MAU() });
kiem('create_round: trang lên máy chính, hai máy giống nhau từng byte', r.ma === 0 && r.kq.mainMachine?.synced === true && giong(V, 'vong-1.json') && giong(V, 'viec.json'), r.loi || r.kq);
r = await goi('add_option', { project: duAn, job: V, tab: 'mau-nen', option: { ten: 'Nền theo giờ', la: 'Sáng ban ngày, tối ban đêm.', hq: 'Phải làm hai bộ màu.' } });
kiem('add_option: phương án mới lên máy chính, giống nhau từng byte', r.ma === 0 && r.kq.options === 3 && r.kq.mainMachine?.synced === true && giong(V, 'vong-1.json'), r.loi || r.kq);
fs.writeFileSync(path.join(duAn, 'báo cáo.html'), '<!doctype html><meta charset="utf-8"><title>Báo cáo</title><p>Báo cáo viết ở máy phụ</p><script>document.title = "x"</script>');
r = await goi('add_html', { project: duAn, job_title: 'Báo cáo tuần', title: 'Báo cáo', file: 'báo cáo.html' });
x = await C.api(mt, `api/html?duAn=${enc(banSao())}&viec=bao-cao-tuan&vong=1`); x2 = Buffer.from(await x.arrayBuffer());
kiem('add_html: trang lưu sẵn lên máy chính đúng từng byte, mở ở đó trong khung bị chốt', r.ma === 0 && r.kq.mainMachine?.synced === true && x.status === 200 && x2.equals(byte(path.join(duAn, 'báo cáo.html'))) && /sandbox/.test(x.headers.get('content-security-policy') || ''), [r.loi || r.kq, x.status, x.headers.get('content-security-policy')]);
const ml = (await (await C.api(mt, 'api/muc-luc')).json()).duAn || [], dA = ml.find(d => d.duong === banSao());
kiem('danh mục của máy chính: dự án mang tên máy và đường dẫn ở máy đó, hai việc', dA?.may === 'may-a' && dA.duongMay === duAn && dA.viec.map(v => v.id).sort().join() === `bao-cao-tuan,${V}`, dA);
const anh = await (await C.api(mt, `api/anh?duAn=${enc(banSao())}&viec=${V}`, { method: 'POST', body: C.PNG })).json().catch(() => ({}));
x = await C.api(mt, `api/tra-loi?duAn=${enc(banSao())}&viec=${V}&vong=1`, { method: 'PUT', body: JSON.stringify({ traLoi: { chon: { 'mau-nen': 1 }, loi: { 'mau-nen': 'nhưng giữ menu tối' }, ghi: [{ id: 1, khoi: 'mo-dau/b0', loai: 'gopy', doan: '', chu: 'góp ý viết ở máy chính', anh: [anh.tep] }], stt: 1, gui: Date.now() }, rev: 0 }) });
r = await goi('get_answers', { project: duAn, job: V });
kiem('chủ dự án trả lời ở máy chính; get_answers ở máy phụ: đã gửi, đúng lựa chọn, ý thêm, góp ý', x.status === 200 && r.ma === 0 && r.kq.status === 'cho-ai' && r.kq.choices?.[0].chosen === 'Phương án B: Nền tối ở màn chơi, nền sáng ở menu' && r.kq.choices[0].remark === 'nhưng giữ menu tối' && r.kq.notes?.[0].text === 'góp ý viết ở máy chính' && r.kq.mainMachine?.synced === true, r.loi || r.kq);
kiem('file câu trả lời và ảnh dán về tới máy phụ đúng từng byte', giong(V, 'vong-1.tra-loi.json') && byte(tepP(V, String(anh.tep))).equals(C.PNG), anh);
r = await goi('get_round', { project: duAn, job: V }); x = await goi('list_jobs', { project: duAn }); x2 = await goi('status');
kiem(`get_round, list_jobs, status (bản ${BAN_PHU}; máy chính trả lời và đã nhận máy này)`, r.ma === 0 && r.kq.status === 'sent by the owner' && x.kq.jobs?.length === 2 && x2.kq.version === BAN_PHU && x2.kq.viewer?.mainMachine?.admitted === true && x2.kq.viewer.mainMachine.thisMachine === 'may-a' && x2.kq.notOnMainMachineYet?.length === 0, [r.loi || r.kq.status, x.kq, x2.kq.viewer]);
// Trang của máy chính xem từ cửa sổ: máy chủ trả vòng kèm tên máy và đường dẫn file câu trả lời ở máy đó.
x = await (await C.api(mt, `api/vong?duAn=${enc(banSao())}&viec=${V}&vong=1`)).json().catch(() => ({}));
kiem('máy chính mở trang đó kèm tên máy và đường dẫn file câu trả lời ở máy phụ', x.may?.ten === 'may-a' && x.may.tepTraLoi === path.join(duAn, 'docs/trang', V, 'vong-1.tra-loi.json'), x.may);
await tatMC();
r = await goi('create_round', { project: duAn, job_title: 'Viết lúc máy chính tắt', content: C.MAU() }); x = await dl(['gui']);
kiem('máy chính tắt: công cụ ghi trang tại máy và nói rõ; doc-lab gui nói chưa gửi được (mã 1)', r.ma === 0 && r.kq.mainMachine?.synced === false && /did not answer/.test(r.kq.mainMachine.note) && x.ma === 1, [r.loi || r.kq, x.ra]);
await batMC(); await C.cho(async () => (await quan()).j.address, 20000, 'cửa mở lại');
x = await dl(['gui']);
kiem('máy chính chạy lại: doc-lab gui gửi trang đang chờ lên, giống nhau từng byte', x.ma === 0 && giong('viet-luc-may-chinh-tat', 'vong-1.json') && giong('viet-luc-may-chinh-tat', 'viec.json'), x.ra + x.loi);
const khoa = dj(path.join(duLieu, 'may-chinh.json')).khoa;
// Một yêu cầu thô tới cửa, như máy phụ Windows gửi: đường dẫn dự án kiểu Windows.
const cua = (duong, than) => new Promise(xong => { const b = Buffer.from(than); const req = http.request({ host: IP, port: CUA, localAddress: IP_A, path: duong, method: 'PUT', agent: false, headers: { 'X-DocLab-Khoa': khoa, 'Content-Length': b.length } }, res => { res.resume(); res.on('end', () => xong(res.statusCode)); }); req.on('error', () => xong(0)); req.end(b); });
const DA_WIN = 'C:\\Users\\Tèo & Tí\\dự án win';
x = []; for (const t of ['vong-1.json', 'viec.json']) x.push(await cua(`/may/tep?duAn=${enc(DA_WIN)}&viec=${V}&ten=${t}`, byte(tepP(V, t))));
const mlW = ((await (await C.api(mt, 'api/muc-luc')).json()).duAn || []).find(d => d.may === 'may-a' && d.duongMay === DA_WIN), vW = mlW ? await (await C.api(mt, `api/vong?duAn=${enc(mlW.duong)}&viec=${V}&vong=1`)).json().catch(() => ({})) : {};
kiem('máy chính nhận trang của một dự án ở đường dẫn kiểu Windows (C:\\…): danh mục gọi dự án bằng tên thư mục cuối, đường dẫn file câu trả lời ở máy đó viết bằng dấu "\\"', x.every(k => k === 200) && mlW?.ten === 'dự án win' && vW.may?.tepTraLoi === `${DA_WIN}\\docs\\trang\\${V}\\vong-1.tra-loi.json`, [x, mlW, vW.may]);
r = await cai(['go']);
kiem('go: mã 0, file nối không còn', r.ma === 0 && !fs.existsSync(path.join(duLieu, 'may-chinh.json')) && !fs.existsSync(LENH), r.ra + r.loi);
await tatMC();
kiem('nhật ký máy chính không có lỗi nào của chính nó, và không có khoá của máy phụ', !/machines: error|TypeError|ReferenceError|UnhandledPromiseRejection/.test(nhatKy) && !!khoa && !nhatKy.includes(khoa), nhatKy.split('\n').filter(d => /rror/.test(d)).slice(0, 5));
const ma = ket(); if (ma === 0) fs.rmSync(goc, { recursive: true, force: true }); process.exit(ma);
