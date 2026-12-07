// DOC.LAB on a máy phụ: the waiting side. The owner answers this machine's pages in the DOC.LAB window of the máy chính and
// presses "Gửi cho AI" there; the T3 Code thread that wrote the page is on this machine, where the máy chính cannot post. So this
// process waits here: every few seconds it asks the máy chính for this machine's jobs (GET /may/ds, the same list `status` reads),
// brings an answers file that changed there down into the project folder, and when the owner has sent the answers:
//   a round written in T3 Code (it carries the thread id `t3`): posts "I finished answering" into that thread with this machine's
//     `t3` command, as the máy chính does for its own pages (app/server.mjs);
//   a round written by Claude Code outside T3 Code (`cc` only): nothing more. The answers file is now here, and the wake-up hook of
//     that session (app/cho-gui.mjs), which watches that file, wakes the AI.
// It is started after a doc-lab tool call on a máy phụ when a page waits and none is running (batCho in app/phu.mjs), as a process
// of its own that outlives the call. It ends by itself when no page waits (vongDangCho in app/phu.mjs says which do), after 3 days,
// and when this machine is no longer joined to a máy chính. One runs at a time: cho-ai-nhip.json names it and when it last looked.
// What was told is kept in cho-ai.json ({ bao: { "<project>\n<job>\n<round>": <the answers' gui> } }); get_answers on this machine
// writes there too, so an AI that already read the answers is not told again. The first run on a machine counts every sending that
// is already here as told: only what the owner sends from then on is posted.
//   node app/cho-ai.mjs          (what batCho starts; it prints nothing; notes go to <data>/cho-ai.log)
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import * as S from './trang.mjs';
import * as P from './phu.mjs';

const NHIP = +process.env.DOCLAB_CHO_NHIP_MS || 4000, NGHI = 15000, SONG = 3 * 86400e3, THU_T3 = 5;
const bam = b => crypto.createHash('sha256').update(b).digest('hex');
const nghi = ms => new Promise(r => setTimeout(r, ms));
const LOG = path.join(S.DATA, 'cho-ai.log');
const log = chu => { try { if ((fs.statSync(LOG, { throwIfNoEntry: false })?.size || 0) > 1 << 20) fs.renameSync(LOG, LOG + '.1'); fs.appendFileSync(LOG, `${new Date().toLocaleString('sv-SE')} ${chu}\n`); } catch { /* a note that could not be written changes nothing */ } };
const tepTL = (p, v, so) => S.vongFile(p, v, so, 'tra-loi.json');
const cuaToi = () => { try { return JSON.parse(fs.readFileSync(P.TEP_NHIP, 'utf8')).pid === process.pid; } catch { return false; } };
const ghiNhip = () => { const tam = `${P.TEP_NHIP}.${process.pid}.tmp`; fs.writeFileSync(tam, JSON.stringify({ pid: process.pid, luc: Date.now() })); fs.renameSync(tam, P.TEP_NHIP); };

async function chay() {
  if (!P.cauHinh() || !(await P.vongDangCho()).length) return;
  // One at a time: another one that is alive and looked lately keeps the place.
  if (await S.withLock(P.TEP_NHIP, async () => { if (P.dangChay() && !cuaToi()) return true; ghiNhip(); return false; })) return;
  if (!(await P.docBao())) {   // the first run on this machine: what is already here was sent before there was anyone to tell
    for (const v of await P.vongDangCho()) if (v.gui) await P.ghiDaDoc(v.duAn, v.viec, v.so, v.gui);
    if (!(await P.docBao())) await S.withLock(P.TEP_BAO, () => S.writeJSON(P.TEP_BAO, { bao: {} }));
  }
  log(`waiting side started (pid ${process.pid})`);
  const batDau = Date.now(), hong = new Map();   // hong: how many times T3 Code did not take the message of a round
  // The app was updated while this ran (git pull): this process still runs the old code. It hands over to a new one, which loads
  // the files as they are now, and ends.
  const MA = ['cho-ai.mjs', 'phu.mjs', 'trang.mjs', 'store.mjs'].map(t => path.join(S.APP_ROOT, 'app', t)), dauMa = () => MA.map(f => fs.statSync(f, { throwIfNoEntry: false })?.mtimeMs || 0).join();
  const maLucDau = dauMa();
  for (;;) {
    if (dauMa() !== maLucDau) { log('the app was updated: handing over to a waiting side that runs the new code'); fs.rmSync(P.TEP_NHIP, { force: true }); await P.batCho().catch(() => {}); return; }
    const c = P.cauHinh();
    if (!c) return log('this machine is no longer joined to a máy chính: stopping');
    if (Date.now() - batDau > SONG) return log('3 days are over: stopping (the next doc-lab tool call starts it again if a page waits)');
    if (!cuaToi()) return log('another waiting side took over: stopping');
    ghiNhip();
    const cho = await P.vongDangCho();
    if (!cho.length) return log('no page of this machine waits for the owner: stopping');
    const tren = await P.dsCho(c);
    for (const v of tren ? cho : []) {
      const f = tepTL(v.duAn, v.viec, v.so);
      const t = tren.find(x => x.duAn === v.duAn && x.viec === v.viec)?.vong?.find(g => g.so === v.so);
      if (t?.traLoi && t.traLoi !== await fsp.readFile(f).then(bam, () => null)) await P.layVe(c, v.duAn, v.viec);
      const gui = await P.guiCua(f), bao = (await P.docBao()) || {};
      if (!gui || bao[P.khoaBao(v.duAn, v.viec, v.so)] === gui) continue;   // not sent, or get_answers read it meanwhile
      if (v.t3) {
        // The `t3` command the newest tool call was given by T3 Code (batCho keeps it): this process may have been started by a call
        // made outside T3 Code.
        const t3 = (await S.readJSONor(P.TEP_T3, null).catch(() => null))?.t3;
        if (typeof t3 === 'string' && path.isAbsolute(t3) && fs.existsSync(t3)) process.env.T3CODE_CLI_PATH = t3;
        const k = P.khoaBao(v.duAn, v.viec, v.so);
        try { await S.guiT3(v.t3, S.loiDaTraLoi(v.duAn, v.ten, v.so, S.rel(v.duAn, f))); log(`posted "answered" of ${v.viec} round ${v.so} into its T3 Code thread`); }
        catch (e) {
          const n = (hong.get(k) || 0) + 1; hong.set(k, n);
          log(`T3 Code did not take the message of ${v.viec} round ${v.so} (${n}/${THU_T3}): ${e.message}`);
          if (n < THU_T3) continue;   // tried again at the next look; after that the round counts as told, so it is not tried forever
        }
      }
      await P.ghiDaDoc(v.duAn, v.viec, v.so, gui);
    }
    await nghi(tren ? NHIP : NGHI);
  }
}
chay().catch(e => log(`stopped on an error: ${e?.stack || e}`)).finally(() => { try { if (cuaToi()) fs.rmSync(P.TEP_NHIP, { force: true }); } catch { /* gone */ } process.exit(0); });
