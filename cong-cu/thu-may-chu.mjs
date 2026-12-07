// Thử máy chủ của app, bộ công cụ cho AI (qua dòng lệnh và qua MCP) và lệnh doc-lab, không cần trình duyệt.
//   node cong-cu/thu-may-chu.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { GOC, MAU, PNG, api, batMayChu, chay, cho, docJSON, goi, moiTruong, nghi, soThu } from './chung.mjs';

const { kiem, ket } = soThu('máy chủ và công cụ');
const mt = moiTruong('may-chu', 8163);
// Yêu cầu thô, đặt được cả Host (fetch không cho đặt). `than` là thân của yêu cầu (chuỗi); kết quả có `ms` là thời gian chờ trả lời.
const tho = (duong, headers = {}, method = 'GET', than) => new Promise(xong => {
  const luc = Date.now();
  const req = http.request({ host: '127.0.0.1', port: mt.cong, path: duong, method, headers: { Host: `127.0.0.1:${mt.cong}`, ...(than === undefined ? {} : { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(than) }), ...headers } }, res => { let d = ''; res.on('data', c => { d += c; }); res.on('end', () => xong({ ma: res.statusCode, than: d, dau: res.headers, ms: Date.now() - luc })); });
  req.on('error', () => xong({ ma: 0, than: '', dau: {}, ms: Date.now() - luc })); req.end(than);
});

/* 1) Công cụ qua dòng lệnh, chưa có máy chủ nào chạy */
let r = await goi(mt, 'status');
kiem('status chạy được khi chưa có gì', r.ma === 0 && r.kq.viewer.running === false && r.kq.waitingForOwner.length === 0, r.loi || r.kq);
r = await goi(mt, 'list_jobs', { project: mt.duAn });
kiem('list_jobs ở dự án chưa có trang: danh sách rỗng', r.ma === 0 && r.kq.jobs.length === 0);
r = await goi(mt, 'create_round', { project: mt.duAn, job_title: 'Chọn màu nền', content: MAU() });
kiem('create_round tạo việc mới', r.ma === 0 && r.kq.job === 'chon-mau-nen' && r.kq.round === 1 && r.kq.questions === 3, r.loi || r.kq);
const viec = 'chon-mau-nen', thuMuc = path.join(mt.duAn, 'docs/trang', viec);
kiem('file của vòng nằm trong thư mục dự án', ['viec.json', 'vong-1.json', 'vong-1.html'].every(f => fs.existsSync(path.join(thuMuc, f))));
const thieu = MAU(); delete thieu.tab[1].pa[0].hq;
r = await goi(mt, 'create_round', { project: mt.duAn, job: viec, content: thieu });
kiem('phương án thiếu hệ quả bị từ chối, lời báo nói đúng chỗ', r.ma === 1 && /pa\[0\]\.hq/.test(r.loi), r.loi);
r = await goi(mt, 'create_round', { project: mt.duAn, job: viec, job_title: 'x', content: MAU() });
kiem('không nhận vừa job vừa job_title', r.ma === 1 && /not both/.test(r.loi));
r = await goi(mt, 'create_round', { project: '/etc', job_title: 'x', content: MAU() });
kiem('dự án ngoài thư mục được phép bị từ chối', r.ma === 1 && /outside the folders/.test(r.loi), r.loi);
r = await goi(mt, 'get_round', { project: mt.duAn, job: viec });
kiem('get_round trả dàn ý: 4 tab, tab câu hỏi có tên phương án', r.ma === 0 && r.kq.tabs.length === 4 && r.kq.tabs[1].options[0] === 'Phương án A: Nền sáng ở mọi màn' && r.kq.tabs[2].options[2].startsWith('Mức Cao'), r.kq);
r = await goi(mt, 'get_round', { project: mt.duAn, job: viec, tab: 'do-kho', full: true });
kiem('get_round với tab là mã: chỉ trả tab đó, nguyên văn, kể cả khi có full', r.ma === 0 && r.kq.tab.id === 'do-kho' && r.kq.tab.pa.length === 3 && !!r.kq.tab.pa[0].hq && !('tabs' in r.kq) && !('content' in r.kq), r.loi || r.kq);
r = await goi(mt, 'get_round', { project: mt.duAn, job: viec, tab: '1' });
kiem('get_round với tab là số thứ tự: "1" là tab mở đầu', r.ma === 0 && r.kq.tab.id === 'mo-dau' && r.kq.tab.khoi.length === 7 && r.kq.round === 1, r.loi || r.kq);
r = await goi(mt, 'get_round', { project: mt.duAn, job: viec, tab: '19' });
kiem('get_round với tab không có: lời báo liệt kê số thứ tự, mã và nhãn của các tab', r.ma === 1 && /no tab "19"/.test(r.loi) && r.loi.includes('2 "mau-nen" (1. Màu nền)'), r.loi);
r = await goi(mt, 'get_guide', { section: 'khuôn' });
kiem('get_guide trả đúng phần được hỏi', r.ma === 0 && typeof r.kq === 'string' && /^## /.test(r.kq), String(r.kq).slice(0, 80));
r = await goi(mt, 'get_answers', { project: mt.duAn, job: viec });
kiem('get_answers khi chưa ai trả lời: 3 câu chưa chọn và có lời dặn chưa gửi', r.ma === 0 && r.kq.choices.length === 3 && r.kq.choices.every(c => c.chosen === null) && r.kq.status === 'cho-ban' && /has not pressed/.test(r.kq.note), r.kq);
r = await chay(process.execPath, [path.join(GOC, 'app/cli.mjs'), 'list_jobs', '{hỏng'], mt.env);
kiem('tham số không phải JSON: mã thoát 2', r.ma === 2);
r = await chay(process.execPath, [path.join(GOC, 'app/cli.mjs')], mt.env);
kiem('gọi không tham số thì liệt kê 9 công cụ, có add_option', r.ma === 0 && (r.ra.match(/^\S+$/gm) || []).length === 9 && /^add_option$/m.test(r.ra), r.ra.slice(0, 200));

/* 2) Máy chủ: các đường và các chốt chặn */
const mc = await batMayChu(mt);
let j = await (await api(mt, 'api/status')).json();
kiem('status của máy chủ', j.app === 'DOC.LAB' && j.windows === 0 && j.pages === 0 && j.pid === mc.p.pid, j);
j = await (await api(mt, 'api/muc-luc')).json();
kiem('mục lục có dự án, việc và vòng đang chờ', j.duAn.length === 1 && j.duAn[0].viec[0].vong[0].tinhTrang === 'cho-ban' && j.duAn[0].viec[0].vong[0].soCau === 3, j);
const q = `duAn=${encodeURIComponent(mt.duAn)}&viec=${viec}&vong=1`;
kiem('Host lạ bị từ chối', (await tho('/api/status', { Host: 'evil.example', 'X-DocLab': '1' })).ma === 403);
kiem('Origin lạ bị từ chối', (await tho('/api/status', { Origin: 'http://evil.example', 'X-DocLab': '1' })).ma === 403);
kiem('Origin "null" (trang lưu chạy trong khung) bị từ chối', (await tho('/api/muc-luc', { Origin: 'null', 'X-DocLab': '1' })).ma === 403);
kiem('yêu cầu từ trang web khác (Sec-Fetch-Site) bị từ chối', (await tho('/', { 'Sec-Fetch-Site': 'cross-site' })).ma === 403);
kiem('gọi API thiếu tiêu đề riêng bị từ chối', (await tho('/api/muc-luc')).ma === 403);
kiem('trang của app tải được không cần tiêu đề riêng', (await tho('/')).ma === 200 && (await tho('/trang.js')).ma === 200);
// Cửa sổ app mở ở địa chỉ kết thúc bằng tên app (bin/doc-lab): đó phải là cùng một trang với địa chỉ gốc. Chỉ đúng tên đó được nhận.
const goc1 = await tho('/'), ten1 = await tho('/DOC.LAB');
kiem('trang của app trả lời ở địa chỉ gốc và ở địa chỉ kết thúc bằng DOC.LAB: cùng nội dung, cùng chốt; tên gần giống thì không có', ten1.ma === 200 && ten1.than === goc1.than && ten1.than.includes('<title>DOC.LAB</title>') && ten1.dau['content-security-policy'] === goc1.dau['content-security-policy'] && (await tho('/DOC.LAB/')).ma === 404 && (await tho('/doc.lab')).ma === 404 && (await tho('/DOC.LABx')).ma === 404, [ten1.ma, ten1.than.length, goc1.than.length]);
kiem('không lấy được file ngoài thư mục ui', (await tho('/..%2Fapp%2Fserver.mjs')).ma === 404 && (await tho('/%2e%2e/app/server.mjs')).ma === 404);
const tep = p => tho(`/api/file?duAn=${encodeURIComponent(mt.duAn)}&path=${encodeURIComponent(p)}`);
fs.writeFileSync(path.join(mt.duAn, 'bi-mat.txt'), 'x'); fs.mkdirSync(path.join(thuMuc, '.an'), { recursive: true }); fs.writeFileSync(path.join(thuMuc, '.an/x.txt'), 'x');
kiem('file ngoài docs/trang không được đưa ra', (await tep('bi-mat.txt')).ma === 403 && (await tep('docs/trang/../../bi-mat.txt')).ma === 403);
kiem('file và thư mục ẩn không được đưa ra', (await tep(`docs/trang/${viec}/.an/x.txt`)).ma === 403);
kiem('dự án chưa có docs/trang: 404', (await tho(`/api/vong?duAn=${encodeURIComponent(mt.goc)}&viec=x&vong=1`, { 'X-DocLab': '1' })).ma === 404);
kiem('dự án ngoài thư mục được phép: 403', (await tho('/api/vong?duAn=%2Fetc&viec=x&vong=1', { 'X-DocLab': '1' })).ma === 403);
j = await (await api(mt, 'api/vong?' + q)).json();
kiem('đọc một vòng: nội dung, câu trả lời rỗng, đường dẫn file câu trả lời', j.noiDung.tab.length === 4 && j.traLoi.rev === 0 && j.tepTraLoi === `docs/trang/${viec}/vong-1.tra-loi.json` && j.khoa === false, j);
const ghi = (traLoi, rev, vong = 1) => api(mt, `api/tra-loi?duAn=${encodeURIComponent(mt.duAn)}&viec=${viec}&vong=${vong}`, { method: 'PUT', body: JSON.stringify({ rev, traLoi }) });
let tl = { chon: { 'mau-nen': 1, 'khong-co': 0, 'do-kho': 9 }, loi: { 'mau-nen': 'nhưng bỏ menu' }, ghi: [{ id: 1, khoi: 'mo-dau/b0', loai: 'gopy', doan: 'con mèo', chu: 'đổi thành con chó', anh: ['anh/x.png', '../../etc/passwd'] }], stt: 1 };
let p = await ghi(tl, 0); j = await p.json();
kiem('lưu câu trả lời: bản ghi số 1', p.status === 200 && j.rev === 1, j);
const dia = docJSON(path.join(thuMuc, 'vong-1.tra-loi.json'));
kiem('câu trả lời được lọc: bỏ câu không có, bỏ số phương án sai, bỏ tên ảnh lạ', JSON.stringify(dia.chon) === '{"mau-nen":1}' && dia.ghi[0].anh.length === 1 && dia.ghi[0].tab === 'mo-dau' && dia.loi['mau-nen'] === 'nhưng bỏ menu', dia);
p = await ghi(tl, 0);
kiem('ghi với số bản cũ: 409, file không đổi', p.status === 409 && (await p.json()).code === 'CONFLICT' && docJSON(path.join(thuMuc, 'vong-1.tra-loi.json')).rev === 1);
p = await ghi({ ...tl, ghi: [{ id: 2, khoi: 'khong/co', loai: 'hoi', chu: 'x' }] }, 1);
kiem('ghi chú bám vào khối không có trên trang: 400', p.status === 400);
p = await api(mt, `api/anh?duAn=${encodeURIComponent(mt.duAn)}&viec=${viec}`, { method: 'POST', body: Buffer.from('không phải ảnh') });
kiem('thứ không phải ảnh bị từ chối', p.status === 400);
p = await api(mt, `api/anh?duAn=${encodeURIComponent(mt.duAn)}&viec=${viec}`, { method: 'POST', body: PNG }); j = await p.json();
kiem('ảnh PNG được lưu vào thư mục anh của việc', p.status === 200 && /^anh\/[\w.-]+\.png$/.test(j.tep) && fs.existsSync(path.join(thuMuc, j.tep)), j);
const a = await tep(`docs/trang/${viec}/${j.tep}`);
kiem('ảnh đọc lại được, kèm chốt không cho chạy như một trang', a.ma === 200 && a.dau['content-type'] === 'image/png' && /sandbox/.test(a.dau['content-security-policy']));
await cho(() => fs.readFileSync(path.join(thuMuc, 'vong-1.html'), 'utf8').includes('đổi thành con chó'), 4000, 'bản lưu .html có ghi chú mới');
kiem('bản lưu .html của vòng được dựng lại sau khi câu trả lời đổi', true);

/* 3) Vòng mới đóng vòng cũ; trang HTML lưu sẵn */
r = await goi(mt, 'create_round', { project: mt.duAn, job: viec, title: 'Vòng 2', content: MAU() });
kiem('vòng 2 của cùng việc', r.ma === 0 && r.kq.round === 2);
p = await ghi(tl, 1);
kiem('vòng cũ không nhận câu trả lời nữa: 403', p.status === 403 && /closed/.test((await p.json()).error));
r = await goi(mt, 'get_answers', { project: mt.duAn, job: viec, round: 1 });
kiem('get_answers đọc được vòng cũ: lựa chọn, ý thêm, góp ý kèm đoạn', r.kq.status === 'cu' && r.kq.choices[0].chosen === 'Phương án B: Nền tối ở màn chơi, nền sáng ở menu' && r.kq.choices[0].remark === 'nhưng bỏ menu' && r.kq.notes[0].so === 'Góp ý 1' && r.kq.notes[0].about === 'đoạn “con mèo”', r.kq);
fs.writeFileSync(path.join(mt.goc, 'bao-cao.html'), '<!doctype html><title>Báo cáo</title><p id="x">Báo cáo cũ</p><script>fetch("/api/status").then(() => { document.title = "GỌI ĐƯỢC"; }, () => { document.title = "BỊ CHẶN"; });</script>');
r = await goi(mt, 'add_html', { project: mt.duAn, job_title: 'Báo cáo tuần', title: 'Báo cáo', file: path.join(mt.goc, 'bao-cao.html') });
kiem('add_html đưa một file .html vào thành trang để đọc', r.ma === 0 && r.kq.file === 'docs/trang/bao-cao-tuan/vong-1.html', r.loi || r.kq);
r = await goi(mt, 'get_round', { project: mt.duAn, job: 'bao-cao-tuan', tab: '1' });
kiem('get_round trên trang HTML lưu sẵn: trả đường dẫn file, không có tab', r.ma === 0 && r.kq.kind === 'html' && r.kq.file === 'docs/trang/bao-cao-tuan/vong-1.html' && !('tab' in r.kq), r.loi || r.kq);
const h = await tho(`/api/html?duAn=${encodeURIComponent(mt.duAn)}&viec=bao-cao-tuan&vong=1`);
kiem('trang lưu được đưa ra với chốt: không nguồn gốc, không mạng', h.ma === 200 && /sandbox allow-scripts/.test(h.dau['content-security-policy']) && /default-src 'none'/.test(h.dau['content-security-policy']) && h.than.includes('Báo cáo cũ'));
r = await goi(mt, 'status');
kiem('status: máy chủ đang chạy, 1 trang chờ chủ dự án', r.kq.viewer.running === true && r.kq.viewer.windows === 0 && r.kq.waitingForOwner.length === 1 && r.kq.waitingForOwner[0].round === 2, r.kq);

/* 4) MCP qua stdio */
const hoi = [{ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }, { jsonrpc: '2.0', method: 'notifications/initialized' }, { jsonrpc: '2.0', id: 2, method: 'tools/list' },
  { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'list_jobs', arguments: { project: mt.duAn } } }, { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'create_round', arguments: { project: mt.duAn, job: viec, content: thieu } } }, { jsonrpc: '2.0', id: 5, method: 'khong/co' },
  { jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'get_round', arguments: { project: mt.duAn, job: viec, round: 1, tab: '2' } } }];
r = await chay(process.execPath, [path.join(GOC, 'app/mcp.mjs')], mt.env, hoi.map(m => JSON.stringify(m)).join('\n') + '\n');
const tra = Object.fromEntries(r.ra.trim().split('\n').map(l => JSON.parse(l)).map(m => [m.id, m]));
kiem('MCP: initialize có tên và lời hướng dẫn', tra[1]?.result.serverInfo.name === 'doc-lab' && tra[1].result.instructions.includes('get_guide'));
kiem('MCP: 9 công cụ, không công cụ nào ghi câu trả lời của chủ dự án', tra[2]?.result.tools.length === 9 && !tra[2].result.tools.some(t => /answer/.test(t.name) && t.name !== 'get_answers'), tra[2]?.result.tools.map(t => t.name));
const ctThem = tra[2]?.result.tools.find(t => t.name === 'add_option');
// Danh sách công cụ được nạp vào mọi phiên AI: mô tả của công cụ mới không quá 400 ký tự.
kiem('MCP: add_option khai job, tab, option là bắt buộc; mô tả không quá 400 ký tự', !!ctThem && ctThem.inputSchema.required.join() === 'job,tab,option' && ctThem.inputSchema.properties.tab.type === 'string' && ctThem.inputSchema.properties.option.type === 'object' && ctThem.description.length <= 400, ctThem && ctThem.description.length);
kiem('MCP: gọi list_jobs', JSON.parse(tra[3].result.content[0].text).jobs.length === 2);
kiem('MCP: lỗi của công cụ trả về isError kèm lời báo', tra[4].result.isError === true && /hq/.test(tra[4].result.content[0].text));
kiem('MCP: get_round khai tham số tab, và trả đúng một tab của vòng cũ', tra[2]?.result.tools.find(t => t.name === 'get_round').inputSchema.properties.tab.type === 'string' && JSON.parse(tra[6].result.content[0].text).tab.id === 'mau-nen', tra[6]?.result);
kiem('MCP: phương thức lạ trả lỗi, và tiến trình tự thoát khi hết đầu vào', tra[5].error.code === -32601 && r.ma === 0 && Object.keys(tra).length === 6);
r = await goi(mt, 'get_guide');
const mauLuat = JSON.parse(String(r.kq).match(/```json\n([\s\S]*?)\n```/)?.[1] || 'null'), duAnMau = path.join(mt.goc, 'du-an-mau');
fs.mkdirSync(duAnMau);
r = await goi(mt, 'create_round', { project: duAnMau, job_title: 'Trang mẫu trong luật', content: mauLuat });
kiem('trang mẫu in trong luật (get_guide) tạo được thành trang thật', r.ma === 0 && r.kq.tabs === 2 && r.kq.questions === 1, r.loi || r.kq);

/* 4b) Mở từ xa: bật bằng tên miền (không chạy đường hầm nào), rồi gọi như đường hầm sẽ gọi: Host là tên miền đó, kèm tiêu đề của Cloudflare */
const HX = 'thu.trycloudflare.com', CF = { 'Cf-Ray': 'thu-1', 'Cf-Connecting-Ip': '203.0.113.7', 'X-Forwarded-For': '203.0.113.7' };
const xa = (duong, headers = {}, method = 'GET', than) => tho(duong, { Host: HX, ...CF, ...headers }, method, than);
const dieuKhien = async (method, than) => { try { const x = await api(mt, 'api/xa', { method, ...(than ? { body: JSON.stringify(than) } : {}) }); return { ma: x.status, j: await x.json() }; } catch (e) { return { ma: 0, j: { error: String(e) } }; } };
const DL = { 'X-DocLab': '1' }, DIEU_HUONG = { 'Sec-Fetch-Mode': 'navigate', 'Sec-Fetch-Dest': 'document' };
let x = await dieuKhien('GET');
j = await (await api(mt, 'api/status')).json();
kiem('xa lúc chưa bật: /api/xa và /api/status đều báo tắt', x.ma === 200 && x.j.on === false && j.remote && j.remote.on === false && j.remote.host === null, [x, j.remote]);
kiem('xa chưa bật: yêu cầu mang tên miền của đường hầm bị 403', (await xa('/')).ma === 403 && (await xa('/api/muc-luc', DL)).ma === 403);
kiem('bật xa: thân thiếu, thân có cả hai, tên miền là địa chỉ tại máy đều bị từ chối', (await dieuKhien('POST', {})).ma === 400 && (await dieuKhien('POST', { host: HX, cloudflared: '/usr/bin/cloudflared' })).ma === 400 && (await dieuKhien('POST', { host: `127.0.0.1:${mt.cong}` })).ma === 400 && (await dieuKhien('POST', { host: 'localhost' })).ma === 400 && (await dieuKhien('GET')).j.on === false);
x = await dieuKhien('POST', { host: HX });
const KHOA = String(x.j.url || '').split('?k=')[1] || 'chua-co-khoa', CK = { Cookie: `dl_k=${KHOA}` };
kiem('bật xa bằng tên miền: trả link https://<tên miền>/?k=<khoá 43 ký tự base64url>', x.ma === 200 && x.j.on === true && /^https:\/\/thu\.trycloudflare\.com\/\?k=[A-Za-z0-9_-]{43}$/.test(x.j.url) && x.j.tunnel === 'external', x);
kiem('bật khi đang bật: trả lại đúng link đang có', typeof x.j.url === 'string' && (await dieuKhien('POST', { host: 'khac.example.com' })).j.url === x.j.url && (await dieuKhien('GET')).j.url === x.j.url);
j = await (await api(mt, 'api/status')).json();
kiem('/api/status tại máy có remote { on, host, since, kept } và không lộ khoá', j.remote?.on === true && j.remote.host === HX && !isNaN(Date.parse(j.remote.since)) && j.remote.kept === false && Object.keys(j.remote).join() === 'on,host,since,kept' && !JSON.stringify(j).includes(KHOA), j);
let k1 = await xa('/'), k2 = await xa('/api/muc-luc', DL);
kiem('từ xa không có khoá: 403 ngay, thân rỗng, không nói lý do', k1.ma === 403 && k2.ma === 403 && k1.than === '' && k2.than === '' && k1.ms < 300, [k1, k2]);
kiem('mọi trả lời cho yêu cầu từ xa có Referrer-Policy: no-referrer', k1.dau['referrer-policy'] === 'no-referrer' && k2.dau['referrer-policy'] === 'no-referrer');
k1 = await xa('/?k=khoa-sai', DIEU_HUONG); k2 = await xa('/', { Cookie: 'dl_k=khoa-sai' });
kiem('khoá sai (trong link hoặc trong cookie): 403 và trả chậm khoảng nửa giây', k1.ma === 403 && k2.ma === 403 && k1.ms >= 450 && k2.ms >= 450 && k1.than === '', [k1.ms, k2.ms]);
k1 = await xa(`/?k=${KHOA}`, DIEU_HUONG);
kiem('link có khoá đúng: 302 về đường dẫn đã bỏ khoá, kèm cookie dl_k đủ thuộc tính', k1.ma === 302 && k1.dau.location === '/' && JSON.stringify(k1.dau['set-cookie']) === JSON.stringify([`dl_k=${KHOA}; Path=/; HttpOnly; Secure; SameSite=Lax`]) && k1.dau['referrer-policy'] === 'no-referrer', k1);
k1 = await xa(`/trang.html?duAn=%2Fa%20b&k=${KHOA}&viec=x`); k2 = await xa(`/.//evil.example/?k=${KHOA}`); const k3 = await xa(`//evil.example/?k=${KHOA}`);
kiem('302 giữ các tham số khác, chỉ bỏ khoá; không bao giờ dẫn sang máy khác', k1.dau.location === '/trang.html?duAn=%2Fa+b&viec=x' && k2.ma === 302 && /^\/[^/]/.test(k2.dau.location) && k3.ma === 302 && k3.dau.location === '/', [k1.dau.location, k2.dau.location, k3.dau.location]);
kiem('khoá trong link không được nhận ở /api/, ở yêu cầu không phải GET, ở yêu cầu không phải mở trang, ở trang nằm trong khung', (await xa(`/api/muc-luc?k=${KHOA}`, DL)).ma === 403 && (await xa(`/?k=${KHOA}`, {}, 'POST')).ma === 403 && (await xa(`/?k=${KHOA}`, { 'Sec-Fetch-Mode': 'cors', 'Sec-Fetch-Dest': 'empty' })).ma === 403 && (await xa(`/?k=${KHOA}`, { 'Sec-Fetch-Mode': 'navigate', 'Sec-Fetch-Dest': 'iframe' })).ma === 403);
k1 = await xa(`/trang.html?k=${KHOA}&viec=a%22b`, { ...DIEU_HUONG, 'Sec-Fetch-Site': 'cross-site' });
kiem('mở link từ site khác (bấm trong chat): nhận cookie, và một trang nhỏ tự đi tiếp tới đường dẫn đã bỏ khoá', k1.ma === 200 && /^text\/html/.test(k1.dau['content-type']) && k1.dau['set-cookie']?.[0].startsWith(`dl_k=${KHOA};`) && k1.than.includes('http-equiv="refresh" content="0;url=/trang.html?viec=a%22b"') && !k1.than.includes(KHOA) && /<title>DOC\.LAB<\/title>/.test(k1.than), k1);
kiem('từ site khác mà không phải bước mở link có khoá đúng: bị từ chối dù có cookie', (await xa('/', { ...CK, ...DIEU_HUONG, 'Sec-Fetch-Site': 'cross-site' })).ma === 403 && (await xa('/api/muc-luc', { ...CK, ...DL, 'Sec-Fetch-Site': 'cross-site' })).ma === 403 && (await xa('/?k=khoa-sai', { ...CK, ...DIEU_HUONG, 'Sec-Fetch-Site': 'cross-site' })).ma === 403 && (await xa(`/?k=${KHOA}`, { ...DIEU_HUONG, 'Sec-Fetch-Site': 'same-site' })).ma === 403);
k1 = await xa('/', CK); k2 = await xa('/trang.js', { ...CK, 'Sec-Fetch-Site': 'same-origin' });
kiem('có cookie: trang của app tải được qua tên miền của đường hầm', k1.ma === 200 && k1.than.includes('<title>DOC.LAB</title>') && /frame-ancestors 'self'/.test(k1.dau['content-security-policy']) && k2.ma === 200 && k1.dau['referrer-policy'] === 'no-referrer');
k1 = await xa('/api/muc-luc', { ...CK, ...DL });
kiem('có cookie: đọc được mục lục; thiếu tiêu đề riêng thì vẫn bị từ chối như tại máy', k1.ma === 200 && JSON.parse(k1.than).duAn.length === 2 && (await xa('/api/muc-luc', CK)).ma === 403, k1.than.slice(0, 120));
k1 = await xa('/api/status', { ...CK, ...DL });
kiem('/api/status từ xa chỉ có app, version, windows, pages', k1.ma === 200 && Object.keys(JSON.parse(k1.than)).join() === 'app,version,windows,pages', k1.than);
const qXa = `/api/tra-loi?duAn=${encodeURIComponent(mt.duAn)}&viec=${viec}&vong=2`, tlXa = JSON.stringify({ rev: 0, traLoi: { chon: { 'do-kho': 2 }, loi: { 'do-kho': 'trả lời từ điện thoại' }, ghi: [], stt: 0 } }), tepXa = path.join(thuMuc, 'vong-2.tra-loi.json');
const GOC_XA = { ...CK, ...DL, 'Sec-Fetch-Site': 'same-origin' };
const laGoc = [];
for (const o of ['https://evil.example', 'null', `http://${HX}`, `http://127.0.0.1:${mt.cong}`, `https://${HX}.evil.example`]) laGoc.push((await xa(qXa, { ...GOC_XA, Origin: o }, 'PUT', tlXa)).ma);
kiem('Origin lạ (site khác, null, http, địa chỉ tại máy, tên miền nhái) đều bị 403 và không ghi gì', laGoc.every(m => m === 403) && !fs.existsSync(tepXa), laGoc);
k1 = await xa(qXa, { ...GOC_XA, Origin: `https://${HX}` }, 'PUT', tlXa);
kiem('có cookie và Origin đúng: lưu được câu trả lời, file trên đĩa đúng', k1.ma === 200 && JSON.parse(k1.than).rev === 1 && docJSON(tepXa).chon['do-kho'] === 2 && docJSON(tepXa).loi['do-kho'] === 'trả lời từ điện thoại', k1);
const hostLa = [];
for (const h of ['khac.trycloudflare.com', `${HX}:443`, `${HX}.`, `127.0.0.1:${mt.cong}`, `localhost:${mt.cong}`]) hostLa.push((await tho('/api/muc-luc', { Host: h, ...CF, ...CK, ...DL })).ma);
kiem('Host không đúng tên miền đã ghi: 403 dù có cookie đúng (kể cả địa chỉ tại máy kèm tiêu đề của đường hầm)', hostLa.every(m => m === 403), hostLa);
kiem('địa chỉ tại máy mà mang một tiêu đề của đường hầm thì bị coi là từ xa', (await tho('/api/muc-luc', { ...DL, 'X-Forwarded-For': '1.2.3.4' })).ma === 403 && (await tho('/api/muc-luc', { ...DL, 'Cf-Ray': 'x' })).ma === 403 && (await tho('/', { 'Cf-Connecting-Ip': '1.2.3.4' })).ma === 403);
const cam = [];
for (const [m, d, t] of [['GET', '/api/xa'], ['POST', '/api/xa', JSON.stringify({ host: 'evil.example.com' })], ['DELETE', '/api/xa'], ['GET', '/api/xa/'], ['POST', '/api/mo', JSON.stringify({ duAn: mt.duAn })]]) cam.push(await xa(d, { ...GOC_XA, Origin: `https://${HX}` }, m, t));
kiem('từ xa không gọi được /api/xa (xem, bật, tắt) và POST /api/mo, dù có cookie đúng; xa vẫn bật với khoá cũ', cam.every(c => c.ma === 403 && c.than === '') && (await dieuKhien('GET')).j.url === x.j.url, cam.map(c => c.ma));
// Luồng sự kiện mở từ xa: nhận được lời chào; tắt xa thì máy chủ đóng luồng.
const luongXa = await new Promise(xong => {
  const kq = { ma: 0, chu: '', dong: false }, yc = http.request({ host: '127.0.0.1', port: mt.cong, path: '/api/events?vai=app', headers: { Host: HX, ...CF, ...CK, 'Sec-Fetch-Site': 'same-origin' } }, res => { kq.ma = res.statusCode; res.on('data', c => { kq.chu += c; xong(kq); }); res.on('end', () => { kq.dong = true; }); res.on('error', () => { kq.dong = true; }); });
  yc.on('error', () => xong(kq)); yc.end(); setTimeout(() => xong(kq), 3000);
});
j = await (await api(mt, 'api/status')).json();
kiem('luồng sự kiện mở từ xa nhận được lời chào; cửa sổ ở xa không tính vào số cửa sổ tại máy', luongXa.ma === 200 && luongXa.chu.includes('event: hello') && j.windows === 0 && (await dieuKhien('GET')).j.remoteWindows === 1, [luongXa, j]);
k1 = await tho('/'); k2 = await tho('/api/muc-luc', DL);
kiem('đang bật xa: yêu cầu tại máy vẫn chạy như cũ, không thêm tiêu đề nào', k1.ma === 200 && k2.ma === 200 && !('referrer-policy' in k1.dau) && (await tho('/api/muc-luc')).ma === 403 && JSON.parse((await tho('/api/muc-luc')).than).error === 'refused: missing X-DocLab header');
x = await dieuKhien('DELETE');
await cho(() => luongXa.dong, 3000, 'luồng từ xa bị đóng').catch(() => {});
kiem('tắt xa: cookie cũ hết dùng được, luồng mở từ xa bị đóng, /api/xa báo tắt', x.ma === 200 && x.j.on === false && (await xa('/api/muc-luc', { ...CK, ...DL })).ma === 403 && (await xa('/', CK)).ma === 403 && luongXa.dong && (await dieuKhien('GET')).j.on === false && (await (await api(mt, 'api/status')).json()).remote.on === false, x);
x = await dieuKhien('POST', { host: HX });
const KHOA2 = String(x.j.url || '').split('?k=')[1];
kiem('bật lại: khoá mới; cookie và link của lần trước không vào được', !!KHOA2 && KHOA2 !== KHOA && (await xa('/api/muc-luc', { ...CK, ...DL })).ma === 403 && (await xa(`/?k=${KHOA}`, DIEU_HUONG)).ma === 403 && (await xa('/api/muc-luc', { Cookie: `dl_k=${KHOA2}`, ...DL })).ma === 200);
kiem('gửi kèm cả cookie cũ lẫn cookie mới: vào được', (await xa('/api/muc-luc', { Cookie: `a=1; dl_k=${KHOA}; dl_k=${KHOA2}; b=2`, ...DL })).ma === 200);
await dieuKhien('DELETE');
await mc.tat();

/* 4b2) AI thêm phương án vào trang đang chờ (add_option), và phương án chủ dự án tự thêm. Chạy trên một dự án riêng, để các phần
   khác của bộ này không đổi số. */
const duAnPA = path.join(mt.goc, 'du-an-pa'), viecPA = 'chon-cach-mo-tu-xa', thuMucPA = path.join(duAnPA, 'docs/trang', viecPA);
fs.mkdirSync(duAnPA);
const PA_MOI = { ten: 'Địa chỉ cố định qua Tailscale', la: 'Một đường hầm do Tailscale giữ, link dùng mãi.', hq: 'Link không đổi qua các lần khởi động lại. Phải bật Funnel cho mạng Tailscale một lần.', kt: 'Tailscale Funnel.' };
const mauPA = MAU(); mauPA.tab[1].pa[0].moi = 1;   // dấu "moi" do người gọi tự đặt: create_round phải bỏ đi
r = await goi(mt, 'create_round', { project: duAnPA, job_title: 'Chọn cách mở từ xa', content: mauPA });
const trangPA = () => docJSON(path.join(thuMucPA, 'vong-1.json')), tepTLPA = path.join(thuMucPA, 'vong-1.tra-loi.json'), ndGoc = trangPA();
kiem('create_round không nhận dấu "moi" từ người gọi', r.ma === 0 && r.kq.job === viecPA && !('moi' in ndGoc.tab[1].pa[0]), r.loi || ndGoc.tab[1].pa[0]);
const mcPA = await batMayChu(mt);
// Một cửa sổ nối luồng sự kiện: trang đang mở nhận phương án mới nhờ tin "file của vòng vừa đổi" mà máy chủ phát ở đây.
const suKien = [], acPA = new AbortController();
fetch(mt.url + 'api/events?vai=app', { signal: acPA.signal }).then(async y => { const doc = y.body.getReader(), giai = new TextDecoder(); for (;;) { const { value, done } = await doc.read(); if (done) break; suKien.push(giai.decode(value, { stream: true })); } }).catch(() => {});
await cho(() => suKien.join('').includes('event: hello'), 4000, 'lời chào của luồng sự kiện').catch(() => {});
await nghi(400);   // máy chủ bắt đầu theo dõi thư mục của dự án ngay sau khi có cửa sổ nối
j = await (await api(mt, 'api/status')).json();
kiem('máy chủ và công cụ cùng báo bản 0.5.0', j.version === '0.6.0' && (await goi(mt, 'status')).kq.version === '0.6.0', j.version);
r = await goi(mt, 'add_option', { project: duAnPA, job: viecPA, tab: 'mau-nen', option: { ...PA_MOI, moi: 1, la2: 'thừa' } });
kiem('add_option nối một phương án vào câu hỏi: trả vòng, tab, tên hiển thị của phương án, và lời dặn báo cho chủ dự án', r.ma === 0 && r.kq.round === 1 && r.kq.tab === 'mau-nen' && r.kq.option === 'Phương án C: Địa chỉ cố định qua Tailscale' && r.kq.options === 3 && /Tell the owner in chat/.test(r.kq.next), r.loi || r.kq);
let ndPA = trangPA();
kiem('file của vòng: phương án mới nằm cuối câu đó với dấu moi do công cụ đặt; mọi thứ có trước giữ nguyên', ndPA.tab[1].pa.length === 3 && Object.keys(ndPA.tab[1].pa[2]).join() === 'ten,la,hq,kt,moi' && ndPA.tab[1].pa[2].moi > 1700000000000 && JSON.stringify(ndPA.tab[1].pa.slice(0, 2)) === JSON.stringify(ndGoc.tab[1].pa) && JSON.stringify([ndPA.tab[0], ndPA.tab[2], ndPA.tab[3]]) === JSON.stringify([ndGoc.tab[0], ndGoc.tab[2], ndGoc.tab[3]]), ndPA.tab[1].pa[2]);
kiem('máy chủ báo qua luồng sự kiện là file của vòng vừa đổi', await cho(() => suKien.join('').includes(`"tep":"${viecPA}/vong-1.json"`), 4000, 'tin đổi của file vòng').then(() => true, () => false), suKien.join('').slice(-300));
const htmlPA = () => fs.readFileSync(path.join(thuMucPA, 'vong-1.html'), 'utf8');
kiem('bản lưu .html được dựng lại ngay, có phương án mới kèm dấu moi', htmlPA().includes('Địa chỉ cố định qua Tailscale') && /"kt":"Tailscale Funnel\.","moi":\d{13}/.test(htmlPA()));
kiem('add_option không tạo file câu trả lời và không để lại file khoá', !fs.existsSync(tepTLPA) && !fs.readdirSync(thuMucPA).some(f => /\.(lock|tmp)$/.test(f)), fs.readdirSync(thuMucPA));
r = await goi(mt, 'get_round', { project: duAnPA, job: viecPA });
kiem('get_round: dàn ý ghi rõ phương án nào được thêm vào sau', r.ma === 0 && r.kq.tabs[1].options.length === 3 && r.kq.tabs[1].options[2] === 'Phương án C: Địa chỉ cố định qua Tailscale (added later)' && r.kq.tabs[1].options[0] === 'Phương án A: Nền sáng ở mọi màn', r.loi || r.kq.tabs[1]);
r = await goi(mt, 'add_option', { project: duAnPA, job: viecPA, tab: '3', option: { ...PA_MOI, ten: 'Hai màn và cửa hàng' } });
kiem('add_option nhận tab theo số thứ tự; thêm vào một thang thì phương án mới không mang tên mức', r.ma === 0 && r.kq.tab === 'do-kho' && r.kq.option === 'Phương án thêm: Hai màn và cửa hàng' && r.kq.options === 4, r.loi || r.kq);
r = await goi(mt, 'get_round', { project: duAnPA, job: viecPA });
kiem('get_round: các mức của thang giữ nguyên tên sau khi có phương án thêm', r.kq.tabs[2].options.map(o => o.split(':')[0]).join() === 'Mức Thấp,Mức Vừa,Mức Cao,Phương án thêm', r.kq.tabs[2]);
j = await (await api(mt, 'api/muc-luc')).json();
const vongPA = () => j.duAn.find(d => d.duong === duAnPA).viec[0].vong[0];
kiem('mục lục có số phương án của trang (để cửa sổ không nhận được tin báo vẫn biết trang có phương án mới)', vongPA().soPA === 11 && vongPA().soCau === 3, vongPA());
// Các lời từ chối của add_option: mã thoát 1, lời báo nói phải làm gì thay
const tuChoi = async (thamSo, mau) => { const y = await goi(mt, 'add_option', { project: duAnPA, job: viecPA, option: PA_MOI, ...thamSo }); return y.ma === 1 && mau.test(y.loi) ? true : y.loi || y.ra; };
let tc = await tuChoi({ tab: 'mo-dau' }, /is a text tab: only a question takes options\. The questions of this page: 2 "mau-nen" \(1\. Màu nền\), 3 "do-kho" \(2\. Độ khó\), 4 "ten-game" \(3\. Tên\)\./);
kiem('add_option vào một tab văn: từ chối, liệt kê các tab câu hỏi', tc === true, tc);
tc = await tuChoi({ tab: '9' }, /has no tab "9"\. Its tabs: 1 "mo-dau" \(Mở đầu\), 2 "mau-nen"/);
kiem('add_option vào tab không có: từ chối, liệt kê các tab', tc === true, tc);
tc = await tuChoi({ tab: 'ten-game' }, /question "ten-game" \(3\. Tên\) already has 4 options, the most a question takes\. Write a new round \(create_round\)/);
kiem('add_option vào câu đã có bốn phương án: từ chối, bảo viết vòng mới', tc === true, tc);
tc = await tuChoi({ tab: 'mau-nen', option: { ten: 'Thiếu hệ quả', la: 'x' } }, /option\.hq \(what follows from choosing it\): missing/);
kiem('add_option với phương án thiếu hệ quả: từ chối như create_round', tc === true, tc);
tc = await tuChoi({ tab: 'mau-nen' }, /already has an option named "Địa chỉ cố định qua Tailscale" \(Phương án C\): nothing was added/);
kiem('add_option lặp lại đúng phương án vừa thêm (gọi lại sau khi tưởng hỏng): từ chối, không thêm bản thứ hai', tc === true && trangPA().tab[1].pa.length === 3, tc);
r = await goi(mt, 'add_option', { project: mt.duAn, job: 'bao-cao-tuan', tab: '1', option: PA_MOI });
kiem('add_option vào việc không có vòng nào là trang: từ chối', r.ma === 1 && /the newest round of job "bao-cao-tuan" is a stored HTML page: it has no question to add an option to/.test(r.loi), r.loi || r.ra);
// Phương án của chủ dự án đi qua máy chủ như mọi câu trả lời
const ghiPA = (traLoi, rev) => api(mt, `api/tra-loi?duAn=${encodeURIComponent(duAnPA)}&viec=${viecPA}&vong=1`, { method: 'PUT', body: JSON.stringify({ rev, traLoi }) });
const TL_PA = { chon: { 'mau-nen': 'rieng', 'do-kho': 'rieng', 'ten-game': 1 }, rieng: { 'mau-nen': { ten: ' Chỉ dùng ở máy nhà ', la: 'Không mở ra ngoài.' }, 'mo-dau': { ten: 'ở tab văn' }, 'ten-game': { ten: '  ' } }, ghi: [] };
p = await ghiPA(TL_PA, 0);
let diaPA = docJSON(tepTLPA);
kiem('máy chủ lưu phương án của chủ dự án: chỉ ở tab câu hỏi, phải có tên; chon là "rieng" chỉ khi câu đó có phương án tự thêm', p.status === 200 && JSON.stringify(diaPA.rieng) === '{"mau-nen":{"ten":"Chỉ dùng ở máy nhà","la":"Không mở ra ngoài."}}' && JSON.stringify(diaPA.chon) === '{"mau-nen":"rieng","ten-game":1}', diaPA);
j = await (await api(mt, 'api/muc-luc')).json();
kiem('mục lục tính câu chọn phương án tự thêm là câu đã chọn', vongPA().daChon === 2, vongPA());
r = await goi(mt, 'list_jobs', { project: duAnPA });
kiem('list_jobs cũng tính như vậy', r.ma === 0 && r.kq.jobs[0].rounds[0].chosen === 2 && r.kq.jobs[0].rounds[0].questions === 3, r.loi || r.kq.jobs[0].rounds[0]);
r = await goi(mt, 'get_answers', { project: duAnPA, job: viecPA });
kiem('get_answers: câu chọn phương án tự thêm ghi "Phương án của chủ dự án: <tên>", kèm tên và mô tả; câu khác như cũ', r.ma === 0 && JSON.stringify(r.kq.choices[0]) === JSON.stringify({ tab: '1. Màu nền', question: 'Màn hình chính dùng nền nào?', chosen: 'Phương án của chủ dự án: Chỉ dùng ở máy nhà', ownOption: { name: 'Chỉ dùng ở máy nhà', description: 'Không mở ra ngoài.' } }) && r.kq.choices[1].chosen === null && r.kq.choices[2].chosen === 'Phương án B: Đặt tên theo nhân vật chính' && !('ownOption' in r.kq.choices[2]), r.loi || r.kq.choices);
const tlTruoc = fs.readFileSync(tepTLPA, 'utf8');
// Qua MCP: thêm một phương án nữa. File câu trả lời không bị đụng tới; lựa chọn "rieng" không lệch vì nó không phải số thứ tự.
r = await chay(process.execPath, [path.join(GOC, 'app/mcp.mjs')], mt.env, [{ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }, { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'add_option', arguments: { project: duAnPA, job: viecPA, tab: 'mau-nen', option: { ...PA_MOI, ten: 'Đường hầm trả tiền' } } } }].map(m => JSON.stringify(m)).join('\n') + '\n');
const traPA = Object.fromEntries(r.ra.trim().split('\n').map(l => JSON.parse(l)).map(m => [m.id, m]));
kiem('MCP: gọi add_option thêm được phương án thứ tư', !traPA[2]?.result.isError && JSON.parse(traPA[2].result.content[0].text).option === 'Phương án D: Đường hầm trả tiền' && trangPA().tab[1].pa.length === 4, traPA[2]?.result);
r = await goi(mt, 'get_answers', { project: duAnPA, job: viecPA });
kiem('thêm phương án không đụng tới file câu trả lời; lựa chọn của chủ dự án vẫn đúng', fs.readFileSync(tepTLPA, 'utf8') === tlTruoc && r.kq.choices[0].chosen === 'Phương án của chủ dự án: Chỉ dùng ở máy nhà' && r.kq.choices[2].chosen === 'Phương án B: Đặt tên theo nhân vật chính');
// Chủ dự án đã gửi: trang đã trả lời xong, không thêm được nữa
p = await ghiPA({ ...TL_PA, gui: Date.now() }, 1);
tc = await tuChoi({ tab: 'do-kho', option: { ...PA_MOI, ten: 'Sau khi gửi' } }, /the owner has already sent their answers to round 1 of job "chon-cach-mo-tu-xa": that page is answered\. Put the new option in a new round \(create_round\)\./);
kiem('add_option vào vòng chủ dự án đã gửi: từ chối, bảo đưa phương án vào vòng mới; trang không đổi', p.status === 200 && tc === true && trangPA().tab[2].pa.length === 4, tc);
// Vòng mới nhất là một trang HTML lưu sẵn: không còn vòng nào thêm được
await goi(mt, 'add_html', { project: duAnPA, job: viecPA, title: 'Báo cáo', file: path.join(mt.goc, 'bao-cao.html') });
tc = await tuChoi({ tab: 'mau-nen', option: { ...PA_MOI, ten: 'Sau trang HTML' } }, /the newest round of job "chon-cach-mo-tu-xa" is a stored HTML page/);
kiem('add_option khi vòng mới nhất là trang HTML: từ chối, vòng cũ không đổi', tc === true && trangPA().tab[1].pa.length === 4, tc);
acPA.abort();
await mcPA.tat();

/* 4c) Máy chủ tự chạy cloudflared: một cloudflared giả in ra những dòng cloudflared thật in rồi chờ tới khi bị tắt */
const cfGia = path.join(mt.goc, 'cf-gia', 'cloudflared-gia'), dauCf = path.join(mt.goc, 'cf-da-chay');
fs.mkdirSync(path.dirname(cfGia));
fs.writeFileSync(cfGia, `#!/bin/sh\necho "$$ $*" > "${dauCf}"\necho "2026-01-01T00:00:00Z INF Requesting new quick Tunnel on trycloudflare.com... (https://api.trycloudflare.com/tunnel)" >&2\necho "2026-01-01T00:00:00Z INF |  https://gia-lap-thu.trycloudflare.com  |" >&2\nsleep 0.3\necho "2026-01-01T00:00:00Z INF Registered tunnel connection connIndex=0" >&2\ntrap 'exit 0' TERM INT\nwhile :; do sleep 0.1; done\n`, { mode: 0o755 });
const cfLa = path.join(mt.goc, 'cf-la', 'cloudflared'), cfHong = path.join(mt.goc, 'cf-gia', 'cloudflared-hong');
fs.mkdirSync(path.dirname(cfLa)); fs.copyFileSync(cfGia, cfLa); fs.chmodSync(cfLa, 0o755);
const song = pid => { if (!(pid > 0)) return false; try { process.kill(pid, 0); return true; } catch { return false; } };   // pid 0 là cả nhóm tiến trình của chính phép thử: không bao giờ gửi tín hiệu tới nó
const pidCf = () => { try { return +fs.readFileSync(dauCf, 'utf8').split(' ')[0]; } catch { return 0; } };
let mc3 = await batMayChu(mt, { DOCLAB_CLOUDFLARED: cfGia });
const tuChoiLenh = [];
for (const l of ['/bin/sh', cfLa, 'cloudflared', path.join(mt.goc, 'khong-co', 'cloudflared')]) tuChoiLenh.push((await dieuKhien('POST', { cloudflared: l })).ma);
kiem('lệnh không phải cloudflared của máy (lệnh khác, file tên cloudflared ở thư mục lạ, đường dẫn tương đối): từ chối và không chạy gì', JSON.stringify(tuChoiLenh) === '[403,403,400,403]' && !fs.existsSync(dauCf) && (await dieuKhien('GET')).j.on === false, tuChoiLenh);
x = await dieuKhien('POST', { cloudflared: cfGia });
kiem('bật xa bằng cloudflared: máy chủ chạy lệnh với đúng tham số và đọc tên miền từ đầu ra của nó', x.ma === 200 && x.j.on === true && x.j.host === 'gia-lap-thu.trycloudflare.com' && x.j.tunnel === 'cloudflared' && fs.readFileSync(dauCf, 'utf8').trim().endsWith(` tunnel --url http://127.0.0.1:${mt.cong} --no-autoupdate`) && song(pidCf()), [x, fs.existsSync(dauCf) && fs.readFileSync(dauCf, 'utf8')]);
let pid1 = pidCf();
await dieuKhien('DELETE');
kiem('tắt xa: tiến trình cloudflared bị tắt theo', pid1 > 0 && await cho(() => !song(pid1), 3000, 'cloudflared giả đã tắt').then(() => true, () => false));
fs.rmSync(dauCf, { force: true }); await dieuKhien('POST', { cloudflared: cfGia }); pid1 = pidCf();
if (pid1 > 0) process.kill(pid1);
kiem('cloudflared tự chết: xa tự tắt, khoá hết dùng được', pid1 > 0 && await cho(async () => (await dieuKhien('GET')).j.on === false, 3000, 'xa tự tắt').then(() => true, () => false));
fs.rmSync(dauCf, { force: true }); x = await dieuKhien('POST', { cloudflared: cfGia }); pid1 = pidCf();
await mc3.tat();
kiem('máy chủ nhận SIGTERM: cloudflared chết theo', x.j.on === true && pid1 > 0 && await cho(() => !song(pid1), 3000, 'cloudflared giả chết theo máy chủ').then(() => true, () => false), mc3.nhatKy().slice(-300));
fs.writeFileSync(cfHong, '#!/bin/sh\necho "2026-01-01T00:00:00Z ERR failed to request quick Tunnel: 429 Too Many Requests" >&2\nexit 1\n', { mode: 0o755 });
mc3 = await batMayChu(mt, { DOCLAB_CLOUDFLARED: cfHong });
x = await dieuKhien('POST', { cloudflared: cfHong });
kiem('cloudflared thoát trước khi có đường hầm: báo lỗi kèm dòng cuối của nó, xa vẫn tắt', x.ma === 400 && /429 Too Many Requests/.test(x.j.error) && (await dieuKhien('GET')).j.on === false, x);
await mc3.tat();

/* 4d) Xa tự tắt: hết giờ rảnh, hết giờ tối đa; và máy chủ không tự thoát khi xa đang bật */
const batXa = async () => { const y = await dieuKhien('POST', { host: HX }); return { Cookie: `dl_k=${String(y.j.url).split('?k=')[1]}`, ...DL }; };
const goiDeu = async (ms, headers) => { const het = Date.now() + ms; let ma = 0; while (Date.now() < het) { ma = (await xa('/api/status', headers)).ma; await nghi(250); } return ma; };
mc3 = await batMayChu(mt, { DOCLAB_XA_IDLE_MIN: '0.02' });   // 1,2 giây
let ckT = await batXa();
kiem('còn yêu cầu từ xa có khoá thì xa không tắt vì rảnh', await goiDeu(2600, ckT) === 200 && (await dieuKhien('GET')).j.on === true);
await nghi(400); await api(mt, 'api/muc-luc');   // yêu cầu tại máy không tính là dùng từ xa
kiem('hết giờ rảnh (DOCLAB_XA_IDLE_MIN) mà không có yêu cầu từ xa: xa tự tắt', await cho(async () => (await dieuKhien('GET')).j.on === false, 3000, 'xa tắt vì rảnh').then(() => true, () => false) && /remote off: no remote request/.test(mc3.nhatKy()), mc3.nhatKy().slice(-200));
await batXa();
kiem('yêu cầu từ xa không có khoá không giữ cho xa bật', await goiDeu(2600, DL) === 403 && (await dieuKhien('GET')).j.on === false);
// Một luồng sự kiện mở từ xa rồi để đó (một tab bị bỏ quên trên điện thoại) không phải là yêu cầu mới: xa vẫn tắt khi hết giờ rảnh.
ckT = await batXa();
const boQuen = await new Promise(xong => {
  const kq = { ma: 0, dong: false }, yc = http.request({ host: '127.0.0.1', port: mt.cong, path: '/api/events?vai=app', headers: { Host: HX, ...CF, Cookie: ckT.Cookie } }, res => { kq.ma = res.statusCode; res.on('data', () => xong(kq)); res.on('end', () => { kq.dong = true; }); res.on('error', () => { kq.dong = true; }); });
  yc.on('error', () => xong(kq)); yc.end(); setTimeout(() => xong(kq), 3000);
});
await nghi(2600);
kiem('một luồng sự kiện mở từ xa rồi bỏ đó không giữ cho xa bật: hết giờ rảnh thì xa tắt và luồng bị đóng', boQuen.ma === 200 && (await dieuKhien('GET')).j.on === false && boQuen.dong, boQuen);
await mc3.tat();
mc3 = await batMayChu(mt, { DOCLAB_XA_MAX_H: '0.0005' });   // 1,8 giây
ckT = await batXa();
kiem('hết giờ tối đa (DOCLAB_XA_MAX_H): xa tắt dù vẫn đang có yêu cầu', await goiDeu(2800, ckT) === 403 && (await dieuKhien('GET')).j.on === false && /remote off: it had been on for/.test(mc3.nhatKy()), mc3.nhatKy().slice(-200));
await mc3.tat();
mc3 = await batMayChu(mt, { DOCLAB_IDLE_MIN: '0.03' });   // máy chủ tự thoát sau 1,8 giây rảnh
await batXa(); await nghi(3400);
kiem('xa đang bật thì máy chủ không tự thoát vì rảnh', mc3.p.exitCode === null);
await dieuKhien('DELETE');
await cho(() => mc3.p.exitCode !== null, 6000, 'máy chủ tự thoát sau khi tắt xa').catch(() => {});
kiem('tắt xa rồi thì máy chủ lại tự thoát khi rảnh', mc3.p.exitCode === 0, mc3.nhatKy().slice(-200));
await mc3.tat();

/* 4e) Địa chỉ cố định: đường hầm do thứ khác giữ (ví dụ Tailscale Funnel). Link giữ nguyên qua các lần máy chủ chạy lại, không có giờ tự tắt */
const HG = 'may-thu.mang-thu.ts.net', TS = { 'X-Forwarded-For': '203.0.113.9', 'X-Forwarded-Host': HG, 'X-Forwarded-Proto': 'https' };   // tiêu đề Tailscale gắn vào; không có tiêu đề nào của Cloudflare
const xaG = (duong, headers = {}) => tho(duong, { Host: HG, ...TS, ...headers });
const tepGiu = path.join(mt.env.DOCLAB_DATA, 'xa.json'), khoaCua = u => String(u).split('?k=')[1], ckCua = u => ({ Cookie: `dl_k=${khoaCua(u)}`, ...DL });
mc3 = await batMayChu(mt, { DOCLAB_XA_IDLE_MIN: '0.02', DOCLAB_IDLE_MIN: '0.03' });   // giờ rảnh: 1,2 giây cho mở từ xa, 1,8 giây cho máy chủ
const saiGiu = [];
for (const t of [{ host: HG, keep: 'co' }, { host: HG, newKey: true }, { cloudflared: cfGia, keep: true }, { keep: true }]) saiGiu.push((await dieuKhien('POST', t)).ma);
kiem('giữ địa chỉ: keep không phải true, newKey thiếu keep, keep đi với cloudflared, keep thiếu host đều bị từ chối và không ghi file', saiGiu.every(m => m === 400) && !fs.existsSync(tepGiu) && (await dieuKhien('GET')).j.on === false, saiGiu);
x = await dieuKhien('POST', { host: HG, keep: true });
const linkG = x.j.url;
kiem('giữ địa chỉ: bật, báo kept, câu trả lời không có giờ tự tắt', x.ma === 200 && x.j.on === true && x.j.kept === true && x.j.tunnel === 'external' && String(linkG).startsWith(`https://${HG}/?k=`) && /^[A-Za-z0-9_-]{43}$/.test(khoaCua(linkG)) && !('closesBy' in x.j) && !('idleMin' in x.j), x);
kiem('giữ địa chỉ: tên và khoá nằm trong xa.json của thư mục dữ liệu, chỉ người dùng này đọc được', docJSON(tepGiu).host === HG && docJSON(tepGiu).key === khoaCua(linkG) && docJSON(tepGiu).on === true && (fs.statSync(tepGiu).mode & 0o777) === 0o600, (fs.statSync(tepGiu).mode & 0o777).toString(8));
j = await (await api(mt, 'api/status')).json();
kiem('/api/status tại máy báo kept và không có khoá', j.remote.on === true && j.remote.kept === true && j.remote.host === HG && !JSON.stringify(j).includes(khoaCua(linkG)), j.remote);
kiem('địa chỉ cố định: yêu cầu đi qua Tailscale có khoá thì vào được, thiếu khoá thì 403', (await xaG('/api/muc-luc', ckCua(linkG))).ma === 200 && (await xaG('/api/muc-luc', DL)).ma === 403 && (await xaG(`/?k=${khoaCua(linkG)}`, DIEU_HUONG)).ma === 302);
await nghi(3400);
kiem('địa chỉ cố định không tự tắt vì rảnh, và giữ cho máy chủ không tự thoát', mc3.p.exitCode === null && (await dieuKhien('GET')).j.url === linkG, mc3.nhatKy().slice(-200));
kiem('đặt lại đúng địa chỉ đó, hoặc xin bật tạm ở tên khác: vẫn link cũ', (await dieuKhien('POST', { host: HG, keep: true })).j.url === linkG && (await dieuKhien('POST', { host: 'khac.example.com' })).j.url === linkG);
await mc3.tat();
kiem('máy chủ tắt: file vẫn ghi là đang bật, khoá còn nguyên', docJSON(tepGiu).on === true && docJSON(tepGiu).key === khoaCua(linkG));
mc3 = await batMayChu(mt, { DOCLAB_CLOUDFLARED: cfGia });
x = await dieuKhien('GET');
kiem('máy chủ chạy lại: mở từ xa tự bật ở địa chỉ cố định với đúng link cũ, cookie cũ vào được', x.j.on === true && x.j.kept === true && x.j.url === linkG && (await xaG('/api/muc-luc', ckCua(linkG))).ma === 200 && /remote on, kept address/.test(mc3.nhatKy()), x.j);
x = await dieuKhien('POST', { host: HG, keep: true, newKey: true });
const linkG2 = x.j.url;
kiem('đổi khoá: link mới, cookie và link cũ hết vào được, file ghi khoá mới', x.ma === 200 && x.j.kept === true && !!khoaCua(linkG2) && khoaCua(linkG2) !== khoaCua(linkG) && (await xaG('/api/muc-luc', ckCua(linkG))).ma === 403 && (await xaG(`/?k=${khoaCua(linkG)}`, DIEU_HUONG)).ma === 403 && (await xaG('/api/muc-luc', ckCua(linkG2))).ma === 200 && docJSON(tepGiu).key === khoaCua(linkG2), x.j);
x = await dieuKhien('DELETE');
kiem('tắt địa chỉ cố định: báo tắt kèm tên còn nhớ, khoá hết vào được, file ghi là tắt mà vẫn giữ tên và khoá', x.ma === 200 && x.j.on === false && x.j.wasOn === true && x.j.keptHost === HG && (await xaG('/api/muc-luc', ckCua(linkG2))).ma === 403 && docJSON(tepGiu).on === false && docJSON(tepGiu).key === khoaCua(linkG2) && (await dieuKhien('GET')).j.keptHost === HG, x.j);
await mc3.tat();
mc3 = await batMayChu(mt, { DOCLAB_CLOUDFLARED: cfGia });
kiem('đã tắt thì máy chủ chạy lại cũng không tự bật', (await dieuKhien('GET')).j.on === false && (await xaG('/api/muc-luc', ckCua(linkG2))).ma === 403);
kiem('bật lại địa chỉ cố định: đúng link trước lúc tắt', (await dieuKhien('POST', { host: HG, keep: true })).j.url === linkG2 && docJSON(tepGiu).on === true);
x = await dieuKhien('POST', { host: 'may-khac.mang-thu.ts.net', keep: true });
kiem('đặt địa chỉ cố định khác: tên mới, khoá mới, link của địa chỉ cũ hết vào được', x.j.kept === true && x.j.host === 'may-khac.mang-thu.ts.net' && khoaCua(x.j.url) !== khoaCua(linkG2) && (await xaG('/api/muc-luc', ckCua(linkG2))).ma === 403 && docJSON(tepGiu).host === 'may-khac.mang-thu.ts.net', x.j);
await dieuKhien('DELETE'); fs.rmSync(tepGiu);
const linkTam = (await dieuKhien('POST', { host: HG })).j.url;
x = await dieuKhien('POST', { host: HG, keep: true });
kiem('đang bật tạm ở một tên rồi xin giữ đúng tên đó: khoá đang dùng được giữ nguyên, thành địa chỉ cố định', !!linkTam && x.j.url === linkTam && x.j.kept === true && docJSON(tepGiu).key === khoaCua(linkTam), x.j);
await dieuKhien('DELETE');
fs.rmSync(dauCf, { force: true });
x = await dieuKhien('POST', { cloudflared: cfGia });
const pidG = pidCf(), xG = await dieuKhien('POST', { host: HG, keep: true });
kiem('đang bật bằng đường hầm tạm rồi đặt địa chỉ cố định: đường hầm tạm bị tắt, địa chỉ cố định thay vào với khoá đã nhớ và ở lại', x.j.tunnel === 'cloudflared' && pidG > 0 && xG.j.kept === true && xG.j.url === linkTam && await cho(() => !song(pidG), 3000, 'cloudflared giả đã tắt').then(() => true, () => false) && (await nghi(300), (await dieuKhien('GET')).j.url === linkTam), [x.j, xG.j]);
await dieuKhien('DELETE');
await mc3.tat();
fs.rmSync(tepGiu, { force: true });   // các phần sau thử máy không có địa chỉ cố định

/* 5) Máy chủ tự thoát khi rảnh, và không thoát khi còn cửa sổ */
const mc2 = await batMayChu(mt, { DOCLAB_IDLE_MIN: '0.03' });   // 1,8 giây
const ac = new AbortController(), luong = fetch(mt.url + 'api/events?vai=app', { signal: ac.signal }).then(x => x.body.getReader().read());
await luong; await nghi(3200);
kiem('còn một cửa sổ nối thì máy chủ không tự thoát', mc2.p.exitCode === null);
ac.abort();
await cho(() => mc2.p.exitCode !== null, 6000, 'máy chủ tự thoát').catch(() => {});
kiem('hết cửa sổ và hết yêu cầu thì máy chủ tự thoát', mc2.p.exitCode === 0, mc2.nhatKy().slice(-200));
await mc2.tat();

/* 6) Lệnh doc-lab: bật không mở cửa sổ, xem trạng thái, tắt */
const lenh = path.join(GOC, 'bin/doc-lab'), envLenh = { ...mt.env, DOCLAB_IDLE_MIN: '1' };
r = await chay(lenh, ['status'], envLenh);
kiem('doc-lab status khi chưa chạy', /không chạy/.test(r.ra));
r = await chay(lenh, ['--no-open'], envLenh);
kiem('doc-lab --no-open bật máy chủ, không mở cửa sổ', r.ma === 0 && /đang chạy/.test(r.ra), r.ra + r.loi);
r = await chay(lenh, ['status'], envLenh);
kiem('doc-lab status khi đang chạy', /"app":"DOC.LAB"/.test(r.ra) && /"windows":0/.test(r.ra), r.ra);
r = await chay(lenh, ['goi', 'list_jobs', JSON.stringify({ project: mt.duAn })], envLenh);
kiem('doc-lab goi gọi được công cụ', r.ma === 0 && JSON.parse(r.ra).jobs.length === 2, r.loi);
kiem('doc-lab status khi chưa mở từ xa: có dòng "Mở từ xa: tắt."', (await chay(lenh, ['status'], envLenh)).ra.includes('\nMở từ xa: tắt.\n'));
r = await chay(lenh, ['--help'], envLenh);
kiem('doc-lab --help: có lệnh xa, và không in lẫn dòng mã nào', /doc-lab xa tat/.test(r.ra) && /DOCLAB_XA_IDLE_MIN/.test(r.ra) && !/^set -u/m.test(r.ra) && r.ra.trim().split('\n').every(d => !d.startsWith('#')), r.ra);
// doc-lab xa: không bao giờ để phép thử chạy cloudflared thật. Lệnh luôn được chỉ tới cloudflared giả, trừ một lần cố ý để nó
// không tìm thấy gì (thư mục nhà giả, PATH đã bỏ mọi thư mục có cloudflared).
const envXa = { ...envLenh, DOCLAB_CLOUDFLARED: cfGia };
const nhaGia = path.join(mt.goc, 'nha-gia'); fs.mkdirSync(nhaGia);
const envKhongCo = { ...envLenh, HOME: nhaGia, PATH: process.env.PATH.split(path.delimiter).filter(d => !fs.existsSync(path.join(d, 'cloudflared'))).join(path.delimiter) };
fs.rmSync(dauCf, { force: true });
r = await chay(lenh, ['xa'], envKhongCo);
kiem('doc-lab xa khi máy không có cloudflared: báo cách cài, không chạy gì, không bật mở từ xa', r.ma === 1 && r.ra === '' && /Không thấy lệnh cloudflared/.test(r.loi) && /DOCLAB_CLOUDFLARED/.test(r.loi) && !fs.existsSync(dauCf) && (await dieuKhien('GET')).j.on === false, r.loi);
r = await chay(lenh, ['xa'], envXa);
kiem('doc-lab xa khi máy chủ đang chạy không biết lệnh đó: máy chủ từ chối, lệnh nói cách làm', r.ma === 1 && r.ra === '' && /không chịu chạy/.test(r.loi) && /doc-lab stop/.test(r.loi) && !fs.existsSync(dauCf) && (await dieuKhien('GET')).j.on === false, r.ra + r.loi);
r = await chay(lenh, ['stop'], envLenh);
kiem('doc-lab stop tắt máy chủ', /Đã tắt/.test(r.ra), r.ra + r.loi);
await cho(() => fetch(mt.url + 'api/status', { headers: { 'X-DocLab': '1' } }).then(() => false, () => true), 4000, 'máy chủ đã tắt').catch(() => {});
r = await chay(lenh, ['xa', 'tat'], envXa);
kiem('doc-lab xa tat khi máy chủ không chạy: nói rõ, không bật gì', r.ma === 0 && /không chạy/.test(r.ra) && await fetch(mt.url + 'api/status', { headers: { 'X-DocLab': '1' } }).then(() => false, () => true), r.ra + r.loi);
r = await chay(lenh, ['xa'], envXa);
const dongXa = r.ra.split('\n');
kiem('doc-lab xa: tự bật máy chủ, in đúng hai dòng: link có khoá, rồi dòng nói link tự tắt khi nào', r.ma === 0 && dongXa.length === 3 && dongXa[2] === '' && /^https:\/\/gia-lap-thu\.trycloudflare\.com\/\?k=[A-Za-z0-9_-]{43}$/.test(dongXa[0]) && /^Link tự tắt sau 120 phút không có yêu cầu từ xa nào, và muộn nhất lúc \d\d:\d\d ngày \d\d\/\d\d\. Tắt ngay: doc-lab xa tat\. Đường hầm vừa mở: link có thể cần tới một phút mới vào được$/.test(dongXa[1]) && r.loi === '', r.ra + r.loi);
const pidXa = pidCf();
j = await (await api(mt, 'api/status')).json();
kiem('sau doc-lab xa: máy chủ chạy, không có cửa sổ nào, cloudflared là con của máy chủ', j.windows === 0 && j.remote.on === true && song(pidXa) && fs.readFileSync(`/proc/${pidXa}/stat`, 'utf8').split(') ')[1].split(' ')[1] === String(j.pid), j);
r = await chay(lenh, ['xa'], envKhongCo);
kiem('doc-lab xa khi đang bật: in lại đúng link đang có (hai dòng, không còn lời dặn chờ), không cần tìm cloudflared', r.ma === 0 && r.ra === `${dongXa[0]}\n${dongXa[1].split('. Đường hầm vừa mở')[0]}\n` && r.loi === '' && pidCf() === pidXa, r.ra + r.loi);
r = await chay(lenh, ['status'], envLenh);
kiem('doc-lab status khi đang mở từ xa: nói đang bật ở tên miền nào, không in khoá', r.ra.includes('Mở từ xa: đang bật ở https://gia-lap-thu.trycloudflare.com/ ') && !r.ra.includes(dongXa[0].split('?k=')[1]), r.ra);
r = await goi(mt, 'status');
kiem('công cụ status: viewer.remote có on và url có khoá', r.ma === 0 && r.kq.viewer.remote?.on === true && r.kq.viewer.remote.url === dongXa[0], r.loi || r.kq?.viewer);
r = await chay(lenh, ['xa', 'tat'], envLenh);
kiem('doc-lab xa tat: tắt, cloudflared chết, máy chủ vẫn chạy', r.ma === 0 && /Đã tắt mở từ xa/.test(r.ra) && await cho(() => !song(pidXa), 3000, 'cloudflared giả đã tắt').then(() => true, () => false) && (await (await api(mt, 'api/status')).json()).remote.on === false, r.ra + r.loi);
r = await chay(lenh, ['xa', 'tat'], envLenh);
kiem('doc-lab xa tat lần nữa: báo là không bật', r.ma === 0 && /Mở từ xa không bật/.test(r.ra), r.ra + r.loi);
r = await goi(mt, 'status');
kiem('công cụ status khi xa tắt: viewer.remote chỉ có on = false', r.ma === 0 && JSON.stringify(r.kq.viewer.remote) === '{"on":false}', r.kq?.viewer);
r = await chay(lenh, ['xa', 'lạ'], envXa);
kiem('doc-lab xa với tham số lạ: mã thoát 2, không bật gì', r.ma === 2 && (await (await api(mt, 'api/status')).json()).remote.on === false);
fs.rmSync(dauCf, { force: true }); await chay(lenh, ['xa'], envXa);
const pidXa2 = pidCf();
r = await chay(lenh, ['stop'], envLenh);
kiem('doc-lab stop khi đang mở từ xa: máy chủ tắt và cloudflared chết theo', /Đã tắt/.test(r.ra) && pidXa2 > 0 && await cho(() => !song(pidXa2), 4000, 'cloudflared giả chết theo máy chủ').then(() => true, () => false), r.ra + r.loi);
await cho(() => fetch(mt.url + 'api/status', { headers: { 'X-DocLab': '1' } }).then(() => false, () => true), 4000, 'máy chủ đã tắt').catch(() => {});
r = await chay(lenh, ['status'], envLenh);
kiem('sau khi tắt: không còn máy chủ ở cổng thử', /không chạy/.test(r.ra), r.ra);
// Địa chỉ cố định qua lệnh doc-lab: đặt, in lại, tắt, bật lại, đổi khoá. Không lần nào cần cloudflared.
const daTat = () => cho(() => fetch(mt.url + 'api/status', { headers: { 'X-DocLab': '1' } }).then(() => false, () => true), 4000, 'máy chủ đã tắt').then(() => true, () => false);
r = await chay(lenh, ['--help'], envLenh);
kiem('doc-lab --help: có các lệnh về địa chỉ cố định, và in tới hết lời đầu file', /doc-lab xa co-dinh <tên>/.test(r.ra) && /doc-lab xa khoa-moi/.test(r.ra) && /doc-lab may-chu/.test(r.ra) && r.ra.trim().endsWith('~/.t3/tools/cloudflared.'), r.ra.slice(-200));
r = await chay(lenh, ['xa', 'co-dinh'], envLenh);
kiem('doc-lab xa co-dinh thiếu tên: mã thoát 2, không bật máy chủ', r.ma === 2 && /Thiếu tên/.test(r.loi) && await daTat(), r.ra + r.loi);
r = await chay(lenh, ['xa', 'khoa-moi'], envLenh);
kiem('doc-lab xa khoa-moi khi máy chưa đặt địa chỉ cố định: nói cách đặt', r.ma === 1 && r.ra === '' && /chưa đặt địa chỉ cố định/.test(r.loi) && /doc-lab xa co-dinh/.test(r.loi), r.ra + r.loi);
r = await chay(lenh, ['xa', 'co-dinh', 'Ten_Sai'], envLenh);
kiem('doc-lab xa co-dinh với tên không phải tên máy chủ: báo lỗi, không đặt gì', r.ma === 1 && r.ra === '' && /Không đặt được địa chỉ cố định/.test(r.loi) && !fs.existsSync(tepGiu), r.ra + r.loi);
r = await chay(lenh, ['xa', 'co-dinh', HG], envLenh);
const dongG = r.ra.split('\n');
kiem('doc-lab xa co-dinh <tên>: in đúng hai dòng: link có khoá, rồi dòng nói đây là địa chỉ cố định', r.ma === 0 && dongG.length === 3 && dongG[2] === '' && dongG[0].startsWith(`https://${HG}/?k=`) && dongG[1] === 'Địa chỉ cố định: link giữ nguyên qua các lần khởi động lại và không tự tắt. Tắt: doc-lab xa tat. Đổi khoá, link cũ hết dùng được: doc-lab xa khoa-moi' && r.loi === '', r.ra + r.loi);
r = await chay(lenh, ['status'], envLenh);
kiem('doc-lab status với địa chỉ cố định: nói là địa chỉ cố định, không in khoá', r.ra.includes(`Mở từ xa: đang bật ở https://${HG}/ (địa chỉ cố định; `) && !r.ra.includes(khoaCua(dongG[0])), r.ra);
r = await chay(lenh, ['stop'], envLenh);
kiem('doc-lab stop khi địa chỉ cố định đang bật: nhắc là link không vào được tới khi máy chủ chạy lại', /Đã tắt/.test(r.ra) && /địa chỉ cố định không vào được/.test(r.ra) && await daTat(), r.ra + r.loi);
r = await chay(lenh, ['xa'], envKhongCo);
kiem('doc-lab xa khi máy chủ không chạy mà máy có địa chỉ cố định: bật máy chủ, in lại đúng link cũ', r.ma === 0 && r.ra === `${dongG[0]}\n${dongG[1]}\n` && r.loi === '', r.ra + r.loi);
r = await chay(lenh, ['xa', 'tat'], envLenh);
kiem('doc-lab xa tat với địa chỉ cố định: tắt, và nói là địa chỉ vẫn được nhớ', r.ma === 0 && /Địa chỉ cố định vẫn được nhớ/.test(r.ra) && (await (await api(mt, 'api/status')).json()).remote.on === false, r.ra + r.loi);
r = await chay(lenh, ['xa'], envKhongCo);
kiem('doc-lab xa sau khi tắt: bật lại ở địa chỉ cố định với đúng link cũ', r.ma === 0 && r.ra === `${dongG[0]}\n${dongG[1]}\n` && r.loi === '', r.ra + r.loi);
r = await chay(lenh, ['xa', 'khoa-moi'], envLenh);
const dongG2 = r.ra.split('\n');
kiem('doc-lab xa khoa-moi: link mới ở cùng địa chỉ, khoá khác', r.ma === 0 && dongG2[0].startsWith(`https://${HG}/?k=`) && dongG2[0] !== dongG[0] && dongG2[1] === dongG[1] && docJSON(tepGiu).key === khoaCua(dongG2[0]), r.ra + r.loi);
r = await chay(lenh, ['may-chu'], envLenh);
kiem('doc-lab may-chu khi máy chủ đã chạy: nói là đã chạy, thoát với mã 0', r.ma === 0 && /đã chạy/.test(r.ra), r.ra + r.loi);
await chay(lenh, ['stop'], envLenh); await daTat();
r = await chay(lenh, ['xa', 'tat'], envLenh);
kiem('doc-lab xa tat khi máy chủ không chạy mà địa chỉ cố định còn ghi là bật: bật máy chủ để ghi lại là đã tắt', r.ma === 0 && /Địa chỉ cố định vẫn được nhớ/.test(r.ra) && docJSON(tepGiu).on === false, r.ra + r.loi);
await chay(lenh, ['stop'], envLenh); await daTat();
// doc-lab may-chu: máy chủ chạy ngay trong lệnh đó, là cách systemd giữ nó chạy.
const pMC = spawn(lenh, ['may-chu'], { env: envLenh, stdio: 'ignore' }), maMC = new Promise(xong => pMC.on('close', (ma, th) => xong(ma ?? th)));
await cho(() => fetch(mt.url + 'api/status', { headers: { 'X-DocLab': '1' } }).then(y => y.ok, () => false), 8000, 'máy chủ chạy trong lệnh may-chu').catch(() => {});
j = await api(mt, 'api/status').then(y => y.json(), () => ({}));
kiem('doc-lab may-chu: máy chủ chạy ngay trong lệnh đó (cùng số tiến trình), địa chỉ cố định đã tắt thì không tự bật', j.pid === pMC.pid && j.remote?.on === false, [j.pid, pMC.pid, j.remote]);
pMC.kill();
kiem('doc-lab may-chu nhận SIGTERM: thoát với mã 0', await maMC === 0);
await daTat();
fs.rmSync(tepGiu, { force: true });
// Máy chủ đang chạy là bản cũ, chưa có /api/xa (tình trạng ngay sau khi cài lệnh mới mà chưa khởi động lại máy chủ): một máy chủ giả đóng vai nó.
const mayCu = http.createServer((req, res) => { const st = req.url === '/api/status'; res.writeHead(st ? 200 : 404, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(st ? { app: 'DOC.LAB', version: '0.1.0', pid: 1, windows: 1, pages: 0 } : { error: `no route ${req.method} ${req.url}` })); });
await new Promise(x => mayCu.listen(mt.cong, '127.0.0.1', x));
fs.rmSync(dauCf, { force: true });
r = await chay(lenh, ['xa'], envXa);
const r2 = await chay(lenh, ['xa', 'tat'], envXa);
kiem('doc-lab xa và doc-lab xa tat khi máy chủ đang chạy là bản cũ: nói rõ là bản cũ và cách làm, không chạy cloudflared', r.ma === 1 && r.ra === '' && /bản cũ/.test(r.loi) && /doc-lab stop/.test(r.loi) && r2.ma === 1 && /bản cũ/.test(r2.loi) && !fs.existsSync(dauCf), [r, r2]);
r = await chay(lenh, ['status'], envLenh);
kiem('doc-lab status với máy chủ bản cũ: in trạng thái như trước, không thêm dòng mở từ xa', r.ma === 0 && /"app":"DOC.LAB"/.test(r.ra) && !/Mở từ xa/.test(r.ra), r.ra);
await new Promise(x => { mayCu.closeAllConnections(); mayCu.close(x); });
process.exit(ket());
