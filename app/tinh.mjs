// DOC.LAB: the read-only .html copy of a round. One file that opens without the app (in a browser, in an editor's file
// viewer): the page's style, its script, the content, the owner's answers so far, and the pictures, all inside.
// Rebuilt whenever the page is created or the owner's answers change. Importing this module turns that on.
import fsp from 'node:fs/promises';
import path from 'node:path';
import * as S from './trang.mjs';

const UI = path.join(S.APP_ROOT, 'ui');
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };
let khuon = null; // the page's parts, read once per process
async function docKhuon() {
  if (khuon) return khuon;
  const [html, css, khoi, chu, js] = await Promise.all(['trang.html', 'trang.css', 'khoi.mjs', 'chu.mjs', 'trang.js'].map(f => fsp.readFile(path.join(UI, f), 'utf8')));
  // One script: the shared block list and the interface words (language, theme) without their "export" words, then the page
  // script without its import lines.
  const script = khoi.replace(/^export /gm, '') + '\n' + chu.replace(/^export /gm, '') + '\n' + js.replace(/^import .*$/gm, '');
  if (/^(import|export) /m.test(script)) throw new Error('ui/trang.js, ui/khoi.mjs or ui/chu.mjs has an import or export this builder does not expect');
  const LINK = '<link rel="stylesheet" href="trang.css">', SCRIPT = '<script type="module" src="trang.js"></script>', TITLE = '<title>DOC.LAB</title>';
  const ICON = '<link rel="icon" href="icon.svg">\n';   // the copy stands alone as one file: the link to the app's icon stays out of it
  const dau = html.indexOf(LINK), cuoi = html.indexOf(SCRIPT);
  if (dau < 0 || cuoi < 0 || !html.slice(0, dau).includes(TITLE)) throw new Error('ui/trang.html: the title, the stylesheet link or the script tag was not found');
  return (khuon = { truoc: html.slice(0, dau).replace(ICON, '').split(TITLE), giua: html.slice(dau + LINK.length, cuoi), sau: html.slice(cuoi + SCRIPT.length), css, script });
}

export async function dungTinh(project, viec, so) {
  const r = await S.readVong(project, viec, so);
  if (r.vong.loai !== 'trang') return null;
  const k = await docKhuon(), anh = {};
  const tenAnh = [...r.traLoi.ghi.flatMap(g => g.anh), ...r.noiDung.tab.flatMap(t => (t.khoi || []).filter(b => b.k === 'anh').map(b => b.tep))];
  // A picture goes into the copy while it is at most 4 MB and the pictures already in it hold less than 20 MB together: the copy
  // is built in memory after every change of the answers, and a page may come from another machine with any number of pictures.
  let tong = 0;
  for (const a of new Set(tenAnh)) {
    try {
      const abs = path.join(S.viecDir(project, viec), a), st = await fsp.stat(abs);
      if (st.size <= 4 << 20 && tong + st.size <= 20 << 20 && MIME[path.extname(a).toLowerCase()]) { anh[a] = `data:${MIME[path.extname(a).toLowerCase()]};base64,${(await fsp.readFile(abs)).toString('base64')}`; tong += st.size; }
    } catch { /* a missing picture stays out of the copy */ }
  }
  const duLieu = { viec: r.viec, vong: r.vong, noiDung: r.noiDung, traLoi: { ...r.traLoi, nhap: null }, anh, luc: new Date().toLocaleString('sv-SE').slice(0, 16) };
  const ten = String(r.vong.ten).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const html = k.truoc.join(`<title>${ten}</title>`) + '<style>\n' + k.css + '</style>' + k.giua +
    '<script type="application/json" id="du-lieu">' + JSON.stringify(duLieu).replace(/</g, '\\u003c') + '</script>\n<script type="module">\n' + k.script + '</script>' + k.sau;
  const file = S.vongFile(project, viec, so, 'html');
  await S.writeFileAtomic(file, html);
  return file;
}
S.datDungTinh(dungTinh);
