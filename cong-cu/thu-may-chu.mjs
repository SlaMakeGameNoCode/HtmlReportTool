// Thử máy chủ của app, bộ công cụ cho AI (qua dòng lệnh và qua MCP) và lệnh doc-lab, không cần trình duyệt.
//   node cong-cu/thu-may-chu.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { GOC, MAU, PNG, api, batMayChu, chay, cho, docJSON, goi, moiTruong, nghi, soThu } from './chung.mjs';

const { kiem, ket } = soThu('máy chủ và công cụ');
const mt = moiTruong('may-chu', 8163);
// Yêu cầu thô, đặt được cả Host (fetch không cho đặt).
const tho = (duong, headers = {}, method = 'GET') => new Promise(xong => {
  const req = http.request({ host: '127.0.0.1', port: mt.cong, path: duong, method, headers: { Host: `127.0.0.1:${mt.cong}`, ...headers } }, res => { let d = ''; res.on('data', c => { d += c; }); res.on('end', () => xong({ ma: res.statusCode, than: d, dau: res.headers })); });
  req.on('error', () => xong({ ma: 0, than: '' })); req.end();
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
kiem('gọi không tham số thì liệt kê 8 công cụ', r.ma === 0 && (r.ra.match(/^\S+$/gm) || []).length === 8, r.ra.slice(0, 200));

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
kiem('MCP: 8 công cụ, không công cụ nào ghi câu trả lời của chủ dự án', tra[2]?.result.tools.length === 8 && !tra[2].result.tools.some(t => /answer/.test(t.name) && t.name !== 'get_answers'), tra[2]?.result.tools.map(t => t.name));
kiem('MCP: gọi list_jobs', JSON.parse(tra[3].result.content[0].text).jobs.length === 2);
kiem('MCP: lỗi của công cụ trả về isError kèm lời báo', tra[4].result.isError === true && /hq/.test(tra[4].result.content[0].text));
kiem('MCP: get_round khai tham số tab, và trả đúng một tab của vòng cũ', tra[2]?.result.tools.find(t => t.name === 'get_round').inputSchema.properties.tab.type === 'string' && JSON.parse(tra[6].result.content[0].text).tab.id === 'mau-nen', tra[6]?.result);
kiem('MCP: phương thức lạ trả lỗi, và tiến trình tự thoát khi hết đầu vào', tra[5].error.code === -32601 && r.ma === 0 && Object.keys(tra).length === 6);
r = await goi(mt, 'get_guide');
const mauLuat = JSON.parse(String(r.kq).match(/```json\n([\s\S]*?)\n```/)?.[1] || 'null'), duAnMau = path.join(mt.goc, 'du-an-mau');
fs.mkdirSync(duAnMau);
r = await goi(mt, 'create_round', { project: duAnMau, job_title: 'Trang mẫu trong luật', content: mauLuat });
kiem('trang mẫu in trong luật (get_guide) tạo được thành trang thật', r.ma === 0 && r.kq.tabs === 2 && r.kq.questions === 1, r.loi || r.kq);
await mc.tat();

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
r = await chay(lenh, ['stop'], envLenh);
kiem('doc-lab stop tắt máy chủ', /Đã tắt/.test(r.ra), r.ra + r.loi);
await cho(() => fetch(mt.url + 'api/status', { headers: { 'X-DocLab': '1' } }).then(() => false, () => true), 4000, 'máy chủ đã tắt').catch(() => {});
r = await chay(lenh, ['status'], envLenh);
kiem('sau khi tắt: không còn máy chủ ở cổng thử', /không chạy/.test(r.ra), r.ra);
process.exit(ket());
