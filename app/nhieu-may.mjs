#!/usr/bin/env node
// DOC.LAB, nhiều máy: phần dòng lệnh. Lệnh doc-lab (bin/doc-lab) chuyển nguyên tham số sang đây:
//   doc-lab may               máy chính: cửa cho máy khác đang mở hay tắt, các máy đã nhận, các máy đang chờ, các máy đã gỡ
//   doc-lab may cho <tên>     nhận một máy đang chờ: trang AI ở máy đó viết sẽ hiện trong DOC.LAB này
//   doc-lab may bo <tên>      gỡ một máy: khoá của nó hết dùng ngay; trang của nó vẫn đọc được, có ghi "đã gỡ". Thêm --xoa: xoá cả
//                             các trang đó ở đây (file trang trong thư mục dự án trên máy kia không bị đụng tới)
//   doc-lab may tat           tắt cửa cho máy khác: không máy nào gửi trang lên được nữa. Mở lại: doc-lab cai-dat nhieu-may
//   doc-lab gui               máy phụ: gửi lên máy chính mọi trang chưa lên, và lấy câu trả lời mới về. Chờ được file lớn.
//   (máy phụ, lệnh khác)      nói rõ là ở máy này không có máy chủ và cửa sổ app
// Mã thoát: 0 xong · 1 không làm được, lý do ở dòng in ra · 2 tham số sai.
// Việc nhận và gỡ máy đi qua máy chủ của app ở chính máy này (/api/may); không ai ở xa gọi được đường đó.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { APP_ROOT, PORT } from './store.mjs';

const [lenh, ...ts] = process.argv.slice(2), ra = (ma, chu) => { console.log(chu); process.exit(ma); };
const ngay = iso => { const d = new Date(iso), z = n => String(n).padStart(2, '0'); return isNaN(d) ? '' : `${z(d.getDate())}/${z(d.getMonth() + 1)} ${z(d.getHours())}:${z(d.getMinutes())}`; };
const api = than => fetch(`http://127.0.0.1:${PORT}/api/may`, { method: than ? 'POST' : 'GET', headers: { 'X-DocLab': '1', ...(than ? { 'Content-Type': 'application/json' } : {}) }, body: than ? JSON.stringify(than) : undefined, signal: AbortSignal.timeout(20000) })
  .then(async r => ({ ma: r.status, j: await r.json().catch(() => ({})) }), () => null);

if (lenh === 'may') {
  let r = await api();
  // Máy chủ là nơi giữ danh sách máy: chưa chạy thì bật nó lên. Windows: lệnh doc-lab ở đó là file Node bin/doc-lab.mjs, chạy bằng
  // chính Node này (không qua shell).
  if (!r) { const [l, t] = process.platform === 'win32' ? [process.execPath, [path.join(APP_ROOT, 'bin', 'doc-lab.mjs')]] : [path.join(APP_ROOT, 'bin', 'doc-lab'), []]; spawnSync(l, [...t, '--no-open'], { stdio: 'ignore', windowsHide: true }); r = await api(); }
  if (!r || r.ma !== 200) ra(1, r ? 'Máy chủ DOC.LAB đang chạy là bản cũ, chưa có phần nhiều máy. Khởi động lại nó (xem dòng lưu ý của  doc-lab cai-dat ), rồi chạy lại lệnh này.' : `Máy chủ DOC.LAB ở cổng ${PORT} không trả lời, nên không xem được các máy. Bật nó bằng: doc-lab --no-open`);
  const [viec, ten, co] = ts;
  if (viec === 'cho' || viec === 'bo') {
    if (!ten || ts.length > (viec === 'bo' ? 3 : 2) || (co && co !== '--xoa')) ra(2, `Cách dùng: doc-lab may ${viec} <tên máy>${viec === 'bo' ? ' [--xoa]' : ''}`);
    const k = await api(viec === 'cho' ? { cho: ten } : { bo: ten, xoa: co === '--xoa' });
    // Lệnh bo nói đúng việc vừa xảy ra: gỡ một máy đã nhận, bỏ một lời xin đang chờ, hay chỉ xoá trang của một máy đã gỡ từ trước.
    const la = ds => (ds || []).some(m => [m.name, m.id].some(t => String(t).toLowerCase() === ten.trim().toLowerCase())), daNhan = la(r.j.admitted), dangCho = la(r.j.waiting), daGo = la(r.j.removed);
    const trang = co ? 'Các trang của nó ở đây đã được xoá; file trang trong thư mục dự án trên máy đó không bị đụng tới.' : `Các trang của nó vẫn đọc được trong DOC.LAB, có ghi "đã gỡ". Xoá cả các trang đó: doc-lab may bo ${ten} --xoa`;
    if (k?.ma === 200) ra(0, viec === 'cho' ? `Đã nhận máy "${ten}". Trang AI ở máy đó viết từ giờ hiện trong DOC.LAB này, có ghi tên máy; câu trả lời của bạn ở đây thì AI ở máy đó đọc được.`
      : daNhan ? `Đã gỡ máy "${ten}": khoá của nó hết dùng ngay. ${trang}`
      : daGo ? `Máy "${ten}" đã được gỡ từ trước${dangCho ? '; lời xin vào lại của nó vừa được bỏ' : ''}. ${trang}`
      : `Đã bỏ lời xin vào của máy "${ten}". Máy đó chưa được nhận nên không có trang nào ở đây; nó xin lại được.`);
    const cho = (r.j.waiting || []).map(m => m.name).join(', ') || 'không có máy nào';
    ra(1, k?.ma === 404 ? (viec === 'cho' ? `Không có máy nào tên "${ten}" đang chờ được nhận. Đang chờ: ${cho}.` : `DOC.LAB này không biết máy nào tên "${ten}". Xem các máy: doc-lab may`)
      : k?.ma === 409 ? `Có hơn một máy mang tên "${ten}". Chạy  doc-lab may  để xem mã của từng máy, rồi dùng mã thay cho tên.` : `Không làm được: ${k?.j?.error || 'máy chủ DOC.LAB không trả lời'}`);
  }
  if (viec === 'tat' && ts.length === 1) {
    const k = await api({ bat: false });
    ra(k?.ma === 200 ? 0 : 1, k?.ma === 200 ? 'Đã tắt cửa cho máy khác: từ giờ không máy nào gửi trang lên DOC.LAB này được, trang chúng viết nằm chờ ở máy chúng. Các máy đã nhận vẫn được nhớ. Mở lại: doc-lab cai-dat nhieu-may' : `Không tắt được: ${k?.j?.error || 'máy chủ DOC.LAB không trả lời'}`);
  }
  if (viec) ra(2, 'Cách dùng: doc-lab may  ·  doc-lab may cho <tên máy>  ·  doc-lab may bo <tên máy> [--xoa]  ·  doc-lab may tat');
  const m = r.j, dong = [], may1 = x => `  ${x.name}${x.os ? `, ${x.os}` : ''}${x.account ? `, tài khoản Tailscale ${x.account}` : ''}, mã ${x.id}`;
  dong.push(!m.on ? 'Cửa cho máy khác: đang tắt. Bật (máy này thành máy chính): doc-lab cai-dat nhieu-may'
    : m.address ? `Cửa cho máy khác: đang mở ở http://${m.address}/ (chỉ máy trong mạng Tailscale của bạn gọi tới được)`
    : `Cửa cho máy khác: đã bật nhưng chưa mở được${/gave no address/.test(m.why || '') ? ' vì Tailscale trên máy này chưa chạy hoặc chưa đăng nhập' : m.why ? ` (${m.why})` : ''}. Máy chủ tự thử lại 15 giây một lần.`);
  dong.push(`Máy đã nhận: ${m.admitted.length || 'chưa có máy nào'}`, ...m.admitted.map(x => `${may1(x)}, nhận lúc ${ngay(x.since)}`));
  dong.push(`Máy đang chờ bạn nhận: ${m.waiting.length || 'không có máy nào'}`, ...m.waiting.map(x => `${may1(x)}, xin lúc ${ngay(x.askedAt)}, lời xin hết hạn ${ngay(x.until)}${x.alreadyAdmitted ? '. Máy này đã được nhận rồi: đây là lời xin bằng một khoá mới (DOC.LAB ở máy đó vừa được cài lại); nhận thì khoá cũ hết dùng' : ''}`));
  if (m.waiting.length) dong.push('  Nhận một máy: doc-lab may cho <tên máy>. Chỉ nhận máy bạn biết là của mình.');
  if (m.removed.length) dong.push(`Máy đã gỡ: ${m.removed.length}`, ...m.removed.map(x => `${may1(x)}, gỡ lúc ${ngay(x.removedAt)}${x.pagesKept ? `; trang của nó còn ở đây (xoá: doc-lab may bo ${x.name} --xoa)` : ''}`));
  ra(0, dong.join('\n'));
}

const P = await import('./phu.mjs'), c = P.cauHinh();
const TT = t => (t.tat ? `Tailscale trên máy này đang tắt, nên chưa gọi được máy đó (Tailscale đang chạy mà vẫn vậy thì địa chỉ của máy này đã đổi: doc-lab cai-dat noi ${c.ten})` : !t.toi ? 'máy đó không trả lời (đang tắt, hoặc không ở trong mạng Tailscale)' : { nhan: 'đã nhận máy này', cho: `máy này (${t.ten}) đang chờ chủ dự án nhận; ở máy đó: doc-lab may cho ${t.ten}`, go: 'chủ dự án đã gỡ máy này', la: 'máy đó không biết máy này (chưa xin, hoặc lời xin đã hết hạn)' }[t.tinhTrang]);
if (lenh === 'gui') {
  if (!c) ra(1, 'Máy này không phải máy phụ (không có file nối với máy chính): trang ở đây hiện trong DOC.LAB của chính máy này, không cần gửi đi đâu.');
  const g = await P.guiHet();
  if (g.tinhTrang !== 'nhan') ra(1, `Chưa gửi được gì lên DOC.LAB của máy "${c.ten}": ${TT(g)}. Trang vẫn nằm trong thư mục dự án ở máy này.${g.toi && g.tinhTrang !== 'cho' ? ` Xin vào lại: doc-lab cai-dat noi ${c.ten}${g.tinhTrang === 'go' ? ' --xin-lai' : ''}` : ''}`);
  console.log(`DOC.LAB của máy "${c.ten}": ${g.xong.length} việc đã khớp (trang đã lên, câu trả lời mới đã về)${g.moi ? `, trong đó ${g.moi} việc vừa có trang gửi lên` : ''}${g.hong.length ? `; ${g.hong.length} việc chưa lên:` : '.'}`);
  for (const [duAn, viec, vi] of g.hong) console.log(`  ${duAn} · ${viec}: ${vi}`);
  process.exit(g.hong.length ? 1 : 0);
}
// Máy phụ, một lệnh cần máy chủ hoặc cửa sổ app (doc-lab, doc-lab xa, doc-lab stop…): ở đây không có hai thứ đó.
if (lenh === 'phu' && c) {
  const t = ts[0] === 'status' ? await P.toi(c, 4000) : null;
  if (t) ra(0, `Máy này là máy phụ của DOC.LAB trên máy "${c.ten}": ${TT(t)}.${t.xa ? ` Đọc từ xa ở máy đó đang bật: https://${t.xa}/` : ''}`);
  ra(ts[0] === 'stop' ? 0 : 1, `Máy này là máy phụ: ở đây không có máy chủ và cửa sổ app. DOC.LAB chạy ở máy "${c.ten}"; chủ dự án đọc và trả lời ở đó.\nỞ máy này dùng được: doc-lab gui (gửi trang chưa lên), doc-lab status, doc-lab goi, doc-lab mcp, doc-lab cai-dat.`);
}
if (lenh === 'phu') ra(1, `File nối máy này với máy chính (${P.TEP}) không đọc được. Nối lại bằng: doc-lab cai-dat noi <tên máy chính>`);
ra(2, 'Cách dùng: doc-lab may [cho <tên máy> | bo <tên máy> [--xoa] | tat]  ·  doc-lab gui');
