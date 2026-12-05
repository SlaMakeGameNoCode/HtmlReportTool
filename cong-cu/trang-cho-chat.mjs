// Dựng một bản chỉ để đọc của một trang, vừa khung chat của T3 Code (công cụ html_render) và vừa màn điện thoại.
// Dùng khi chủ dự án không ngồi ở máy: họ đọc trang trong khung chat rồi trả lời trong chat bằng số câu và mã phương án.
//   node cong-cu/trang-cho-chat.mjs <file vong-<n>.json> <file .html ghi ra>
// Trang ra không có nền riêng và dùng biến màu của khung chat, đúng điều html_render đòi. Ảnh được ghi bằng đường dẫn
// tuyệt đối; html_render tự nhúng ảnh.
import fs from 'node:fs';
import path from 'node:path';
import { NHAN, tenPA } from '../ui/khoi.mjs';

const [nguon, dich] = process.argv.slice(2);
if (!nguon || !dich) { console.error('Dùng: node cong-cu/trang-cho-chat.mjs <vong-<n>.json> <file .html ghi ra>'); process.exit(2); }
const trang = JSON.parse(fs.readFileSync(nguon, 'utf8')), thuMuc = path.dirname(path.resolve(nguon));

const e = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const chu = s => e(s).split('**').map((p, i) => (i % 2 ? `<strong>${p}</strong>` : p)).join('');   // **đậm**
const anh = tep => (path.isAbsolute(tep) ? tep : path.join(thuMuc, tep));

function khoi(k) {
  if (k.k === 'p') return `<p>${chu(k.c)}</p>`;
  if (k.k === 'h') return `<h3>${chu(k.c)}</h3>`;
  if (k.k === 'q') return `<blockquote><span class="nhan">${chu(k.t || 'Trích')}</span>${chu(k.c)}</blockquote>`;
  if (k.k === 'ul' || k.k === 'ol') return `<${k.k}>${k.c.map(m => `<li>${chu(m)}</li>`).join('')}</${k.k}>`;
  if (k.k === 'anh') return `<figure><img src="${e(anh(k.tep))}" alt="">${k.chu ? `<figcaption>${chu(k.chu)}</figcaption>` : ''}</figure>`;
  return '';
}
function cauHoi(t) {
  const pa = t.pa.map((p, i) => `<div class="pa${t.nghieng === i ? ' nghieng' : ''}"><h4>${e(tenPA(t, i))}: ${chu(p.ten)}</h4>` +
    (p.moi ? '<p class="dau">Mới thêm</p>' : '') +   // phương án AI thêm vào sau khi trang đã viết (công cụ add_option)
    (t.nghieng === i ? '<p class="dau">AI nghiêng về phương án này</p>' : '') +
    NHAN.filter(([ma]) => p[ma]).map(([ma, nhan]) => `<p><span class="nhan">${nhan}</span>${chu(p[ma])}</p>`).join('') + '</div>').join('');
  return (t.loi ? `<blockquote><span class="nhan">Bạn viết</span>${chu(t.loi)}</blockquote>` : '') +
    `<p><span class="nhan">${chu(t.nhanLo || 'Điều tôi lo.')}</span>${chu(t.lo)}</p>` + pa +
    (t.nghieng != null && t.vi ? `<p><span class="nhan">Vì sao AI nghiêng về ${e(tenPA(t, t.nghieng))}</span>${chu(t.vi)}</p>` : '');
}

const soCau = trang.tab.filter(t => t.pa).length;
const html = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(trang.ten)}</title>
<style>
  .dl { font: 15px/1.6 var(--font-sans); color: var(--foreground); overflow-wrap: anywhere; }
  .dl h2 { font-size: 17px; line-height: 1.35; margin: 0 0 10px; }
  .dl h3 { font-size: 15px; margin: 18px 0 6px; }
  .dl h4 { font-size: 15px; margin: 0 0 6px; }
  .dl p { margin: 0 0 10px; }
  .dl ul, .dl ol { margin: 0 0 10px; padding-left: 22px; }
  .dl li { margin-bottom: 6px; }
  .dl blockquote { margin: 0 0 10px; padding: 8px 12px; border-left: 3px solid var(--primary); background: var(--muted); border-radius: var(--radius); }
  .dl .nhan { display: block; font-size: 12px; font-weight: 700; color: var(--muted-foreground); text-transform: uppercase; letter-spacing: .03em; }
  .dl .pa { border: 1px solid var(--border); border-radius: var(--radius); padding: 12px 14px; margin: 0 0 12px; }
  .dl .pa.nghieng { border-color: var(--primary); }
  .dl .dau { font-size: 12px; font-weight: 700; color: var(--primary); }
  .dl figure { margin: 0 0 12px; } .dl img { max-width: 100%; height: auto; border-radius: var(--radius); }
  .dl figcaption { font-size: 13px; color: var(--muted-foreground); }
  .dl nav { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 14px; }
  .dl nav button { font: inherit; font-size: 13px; padding: 6px 10px; border: 1px solid var(--border); border-radius: 999px; background: transparent; color: var(--foreground); cursor: pointer; }
  .dl nav button[aria-selected="true"] { background: var(--primary); color: var(--primary-foreground); border-color: var(--primary); }
  .dl section[hidden] { display: none; }
  .dl .cuoi { margin-top: 16px; padding-top: 10px; border-top: 1px solid var(--border); font-size: 13px; color: var(--muted-foreground); }
</style></head>
<body><div class="dl">
<nav>${trang.tab.map((t, i) => `<button type="button" data-tab="${i}" aria-selected="${i === 0}">${chu(t.nhan)}</button>`).join('')}</nav>
${trang.tab.map((t, i) => `<section data-tab="${i}"${i ? ' hidden' : ''}><h2>${chu(t.ten)}</h2>${t.pa ? cauHoi(t) : t.khoi.map(khoi).join('')}</section>`).join('\n')}
<p class="cuoi">Bản chỉ để đọc của trang DOC.LAB “${e(trang.ten)}”.${soCau ? ` Trang có ${soCau} câu cần chọn: trả lời trong chat bằng số câu và tên phương án, ví dụ “22 Vừa, 23 B”. Góp ý thì ghi kèm số câu hoặc tên tab.` : ''}</p>
</div>
<script>
  document.querySelectorAll('.dl nav button').forEach(function (b) { b.addEventListener('click', function () {
    document.querySelectorAll('.dl nav button').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
    document.querySelectorAll('.dl section').forEach(function (s) { s.hidden = s.dataset.tab !== b.dataset.tab; });
  }); });
</script></body></html>
`;
fs.mkdirSync(path.dirname(path.resolve(dich)), { recursive: true });
fs.writeFileSync(dich, html);
console.log(`${dich}: ${trang.tab.length} tab, ${soCau} câu hỏi, ${html.length} ký tự`);
