// DOC.LAB tools for agents (served over MCP by app/mcp.mjs, and from the command line by app/cli.mjs). Every tool except
// open_viewer works straight on the project's files through app/trang.mjs: nothing has to be running, and nothing is started.
// No tool here writes the owner's answers: only the app window does.
// The whole list is sent to the agent in every session: each word of a description costs tokens every time. Keep them tight.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import * as S from './trang.mjs';
import './tinh.mjs'; // turns on the read-only .html copy of every page written here

export const VERSION = S.VERSION;
export const INSTRUCTIONS = `DOC.LAB shows the owner work pages. A job is one exchange about one thing; each round of it is one page with tabs: text, and questions that each offer 2 to 4 options. The owner reads in the DOC.LAB window, picks options, and writes questions and comments next to the passages they are about. You write pages with these tools and read the answers with get_answers.
Pages are files in <project>/docs/trang/<job>/. Pass "project" as the absolute path of the project folder (default: the folder this server was started in, when it has docs/trang; else the project used last).
Call get_guide once before you write your first page. Loop: create_round → tell the owner in chat what the page is for → the owner answers in the window and presses "Gửi cho AI" → get_answers → act on it, or answer in a new round.
Only open_viewer opens a window. The owner's choices and notes are theirs: no tool writes them, and never edit a *.tra-loi.json file.`;

const P = { project: { type: 'string', description: 'Absolute path of the project folder. Optional: see the server instructions for the default.' } };
const JOB = { ...P, job: { type: 'string', description: 'Job id, from list_jobs.' } };
const ROUND = { ...JOB, round: { type: 'integer', description: 'Round number. Default: the newest round of the job.' } };
const NEW = { ...P,
  job: { type: 'string', description: 'Id of an existing job: adds a round to it. Pass this or job_title, not both.' },
  job_title: { type: 'string', description: 'Title of a new job, in the owner\'s language: starts the job. Its id is made from the title.' },
  title: { type: 'string', description: 'Title of this page, e.g. "Vòng 2: trả lời ghi chú, còn một câu mở".' } };

export const TOOLS = [
  { name: 'status', description: 'What DOC.LAB knows right now: whether its window is open, the projects it has shown, the pages waiting for the owner, and the pages the owner sent back that have no newer round yet. "viewer.remote": whether remote access is on, and then "url", the link the owner opens from a phone or another machine. Starts nothing.', inputSchema: { type: 'object', properties: {} } },
  { name: 'get_guide', description: 'The rules for writing a work page (the page format, what every option must say, how a round follows a round, what belongs to the owner). Read once before your first page.', inputSchema: { type: 'object', properties: { section: { type: 'string', description: 'Only the sections whose heading contains this.' } } } },
  { name: 'list_jobs', description: 'The jobs of a project and the rounds of each, with status: waiting for the owner, sent by the owner, closed (an older round), or read-only (a stored HTML page).', inputSchema: { type: 'object', properties: P } },
  { name: 'create_round', description: 'Writes a new page for the owner to read and answer: the next round of a job, or the first round of a new job. Earlier rounds of that job become read-only. Give the page as "content" or, for a long page, as "content_file".', inputSchema: { type: 'object', properties: { ...NEW, content: { type: 'object', description: 'The page: { "tab": [ ... ] }. The format is in get_guide.' }, content_file: { type: 'string', description: 'Path of a JSON file that holds the page (absolute, or relative to the project folder).' } } } },
  { name: 'add_option', description: 'Adds one option to a question of a job\'s newest page while it still waits for the owner: a way that came up in chat after the page was written. An open page shows it at once, marked "Mới thêm"; the other options and the owner\'s answers stay. It cannot edit or remove an option, give a question a fifth one, or change a page the owner has sent or an older round: write a new round for that.', inputSchema: { type: 'object', properties: { ...JOB, tab: { type: 'string', description: 'The question: its tab id from get_round, or its position ("2" is the second tab).' }, option: { type: 'object', description: 'As an option in create_round: "ten", "la", "hq" (what follows from choosing it); optional "ah", "them", "kt", "khac".' } }, required: ['job', 'tab', 'option'] } },
  { name: 'add_html', description: 'Puts an existing .html file into a job as a page to read (a report, an older page). It is copied in, shown as it is, and takes no answers.', inputSchema: { type: 'object', properties: { ...NEW, file: { type: 'string', description: 'Path of the .html file (absolute, or relative to the project folder).' } }, required: ['file'] } },
  { name: 'get_answers', description: 'What the owner answered on a page: the option chosen for each question, their remark on it, and their questions and comments, each with the passage it is about. Read it when the owner says they have answered. "status" tells whether they pressed "Gửi cho AI".', inputSchema: { type: 'object', properties: ROUND, required: ['job'] } },
  { name: 'get_round', description: 'A page as it was written. Without "tab" or "full": its outline (the tabs and the names of their options). Use it to see what an earlier round said without opening files.', inputSchema: { type: 'object', properties: { ...ROUND, tab: { type: 'string', description: 'Give one tab in full: its id from the outline, or its position ("1" is the opening tab).' }, full: { type: 'boolean', description: 'Give the whole page. It is long: ask for one tab when that is enough.' } }, required: ['job'] } },
  { name: 'open_viewer', description: 'Opens the DOC.LAB window on a page so the owner can read it. Starts the app if it is not running. Call it when the owner is waiting for the page you just wrote or asks to see one; not while working unattended.', inputSchema: { type: 'object', properties: ROUND } },
];

/* ───────── helpers ───────── */
async function projectOf(args) {
  if (args.project) return S.checkProject(args.project);
  const cwd = process.cwd();
  if (fs.existsSync(S.trangDir(cwd))) return S.checkProject(cwd);
  const gan = (await S.readState()).recent.find(d => !S.laBanSao(d));   // never the copy of another machine's project
  if (gan) return S.checkProject(gan);
  throw new S.DocError('Pass "project": the absolute path of the project folder. (No docs/trang folder where this runs, and no project was used before.)');
}
// A machine joined to the DOC.LAB of another ("máy phụ", app/phu.mjs): its tools write here as always, then send the job there.
// On any other machine this is null and nothing of that part is loaded.
const phu = async () => (fs.existsSync(path.join(S.DATA, 'may-chinh.json')) ? import('./phu.mjs') : null);
const len = async (project, viec) => { const p = await phu(); return p ? { mainMachine: await p.dongBoViec(project, viec) } : {}; };
function server(method, p, payload) {
  return new Promise(resolve => {
    const data = payload ? JSON.stringify(payload) : null;
    const req = http.request({ host: '127.0.0.1', port: S.PORT, path: p, method, timeout: 2500, headers: { 'X-DocLab': '1', Host: `127.0.0.1:${S.PORT}`, ...(data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {}) } }, res => {
      const chunks = []; res.on('data', c => chunks.push(c)); res.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { resolve(null); } });
    });
    req.on('error', () => resolve(null)); req.on('timeout', () => { req.destroy(); resolve(null); });
    if (data) req.write(data); req.end();
  });
}
const viewer = async () => { const s = await server('GET', '/api/status'); return s && s.app === 'DOC.LAB' ? s : null; };
const pause = ms => new Promise(r => setTimeout(r, ms));
const detached = (cmd, args, hide = true) => spawn(cmd, args, { detached: true, stdio: 'ignore', windowsHide: hide }).on('error', () => {}).unref();
// The launcher (the doc-lab command) starts the server and opens an app window, as [program, arguments]. Linux: the shell script
// bin/doc-lab. Windows: the same command written for Node (bin/doc-lab.mjs, or the installed ~/.local/bin/doc-lab.mjs, which carries
// this machine's folders), run by this very Node. Elsewhere open_viewer starts the server itself and opens the page in the default
// browser. DOCLAB_LAUNCH names another launcher; DOCLAB_BROWSER names the command that opens a URL.
function findLauncher() {
  if (process.env.DOCLAB_LAUNCH) return [process.env.DOCLAB_LAUNCH, []];
  if (process.platform === 'win32') { const f = [path.join(os.homedir(), '.local', 'bin', 'doc-lab.mjs'), path.join(S.APP_ROOT, 'bin', 'doc-lab.mjs')].find(x => fs.existsSync(x)); return f ? [process.execPath, [f]] : null; }
  if (process.platform !== 'linux') return null;
  const f = [path.join(os.homedir(), '.local', 'bin', 'doc-lab'), path.join(S.APP_ROOT, 'bin', 'doc-lab')].find(x => fs.existsSync(x));
  return f ? [f, []] : null;
}
// Windows: a machine the installer set up as a secondary (máy phụ) has no server and no window of its own.
const kieuPhu = () => { try { return JSON.parse(fs.readFileSync(path.join(S.DATA, 'cai-dat.json'), 'utf8')).kieu === 'phu'; } catch { return false; } };
/** The command that opens `url` in the default browser, as [program, arguments]; null when there is none for this URL. No shell
 *  takes part on any system. On Windows that matters: `cmd /c start` reads "&" and "%xx" in an address as its own syntax (the rest
 *  of the address is cut off, and what follows an "&" runs as a command). There the system's own URL handler is started straight,
 *  by its full path (a program of that name in the project folder is never the one that runs), and only for an http(s) address
 *  without a space or a quote: that handler would open a file or start a program just as readily. */
export function lenhMoUrl(url, he = process.platform, env = process.env) {
  if (env.DOCLAB_BROWSER) return [env.DOCLAB_BROWSER, [url]];
  if (he !== 'win32') return [he === 'darwin' ? 'open' : 'xdg-open', [url]];
  if (!/^https?:\/\/[^\s"<>^|`]+$/.test(url)) return null;
  return [path.win32.join(env.SystemRoot || env.windir || 'C:\\Windows', 'System32', 'rundll32.exe'), ['url.dll,FileProtocolHandler', url]];
}
function openInBrowser(url) {
  const l = lenhMoUrl(url);
  if (l) detached(l[0], l[1], process.platform !== 'win32' || !!process.env.DOCLAB_BROWSER);   // the handler shows the browser the way it was itself started: never hidden
}
let opening = null, launchedAt = 0; // open_viewer: one launch at a time, and none while a window launched moments ago has not connected yet
const STATUS = { 'cho-ban': 'waiting for the owner', 'cho-ai': 'sent by the owner', cu: 'closed', xem: 'read-only', xong: 'marked done by the owner' };
const iso = ms => (ms ? new Date(ms).toISOString() : null);
const roundOut = v => ({ round: v.so, title: v.ten, kind: v.loai === 'trang' ? 'page' : 'html', status: STATUS[v.tinhTrang], ...(v.loai === 'trang' ? { questions: v.soCau, chosen: v.daChon, notes: v.soGhi } : {}), changedAt: iso(v.sua) });
async function pageOf(args, project) {
  if (!!args.content === !!args.content_file) throw new S.DocError('pass the page as "content" (an object) or as "content_file" (the path of a JSON file), not both');
  if (args.content) return args.content;
  const tep = S.duongHe(args.content_file), file = path.isAbsolute(tep) ? tep : path.resolve(project, tep);
  let text; try { text = await fsp.readFile(file, 'utf8'); } catch { throw new S.DocError(`${file}: no such file`, 'NOT_FOUND'); }
  try { return JSON.parse(text.replace(/^\uFEFF/, '')); } catch (e) { throw new S.DocError(`${file} is not JSON: ${e.message}`); }   // a byte order mark, as Windows editors write one, is no part of the page
}

// A project that is this DOC.LAB's copy of another machine's is not for the agents of this machine. The owner reads those pages in
// the window and gives the answer to the AI that wrote them; each machine's AI reads its own machine's files and no other's (the
// owner's rule, 2026-12-07). So the tools that hand a page or its answers to an agent (list_jobs, get_round, get_answers) refuse a
// copy, and status names its pages by ids only. open_viewer still shows one to the owner: it returns nothing of the page.
// (Writing there is refused in app/store.mjs, khongBanSao.) The refusal names the machine and nothing else that machine wrote.
const cuaMayNay = project => { const m = S.banSao(project); if (m) throw new S.DocError(`${project} holds DOC.LAB's copy of pages written on the machine "${m.ten}". The tools of this machine do not read them: the AI on that machine reads and continues its own pages. If the owner brought you a message about one of them, tell them it is for the AI on that machine.`, 'FORBIDDEN'); return project; };

/* ───────── the tools ───────── */
export const IMPL = {
  async status() {
    const p = await phu(), ml = await S.mucLuc(), cua = ml.duAn.filter(d => !d.may), khac = ml.duAn.filter(d => d.may);
    const pick = (ds, tt) => ds.flatMap(d => d.viec.flatMap(v => v.vong.filter(g => g.tinhTrang === tt).map(g => ({ project: d.duong, job: v.id, jobTitle: v.ten, round: g.so, title: g.ten, changedAt: iso(g.sua) }))));
    // Another machine's pages are only counted, per machine: its job ids, titles and paths are text that machine chose, and none of
    // it reaches an agent of this machine (a job id can be a sentence). The machine's name is the one word of it said here.
    const dem = (d, tt) => d.viec.reduce((n, v) => n + v.vong.filter(g => g.tinhTrang === tt).length, 0);
    const cacMay = ds => [...new Set(ds.map(d => d.may))].map(ten => { const cua = ds.filter(d => d.may === ten); return { machine: ten, waitingForOwner: cua.reduce((n, d) => n + dem(d, 'cho-ban'), 0), sentByOwner: cua.reduce((n, d) => n + dem(d, 'cho-ai'), 0) }; });
    const chung = { app: 'DOC.LAB', version: S.VERSION }, hai = ds => ({ waitingForOwner: pick(ds, 'cho-ban'), sentByOwner: pick(ds, 'cho-ai') });
    if (p) {   // this machine has no DOC.LAB of its own: the states come from the main machine, where the owner answers
      const m = await p.tinhTrang(), tu = tt => m.viec.flatMap(v => v.vong.filter(g => g.tinhTrang === tt).map(g => ({ project: v.duAn, job: v.viec, jobTitle: v.ten, round: g.so, title: g.ten })));
      return { ...chung, viewer: { running: false, mainMachine: m.main }, projects: cua.map(d => d.duong),
        ...(m.viec ? { waitingForOwner: tu('cho-ban'), sentByOwner: tu('cho-ai') } : { ...hai(cua), note: `DOC.LAB on "${m.main.name}" could not be asked: the two lists come from this machine's files, as last fetched.` }),
        notOnMainMachineYet: m.cho.map(([project, job]) => ({ project, job })), mayUse: S.ROOTS };
    }
    const s = await viewer(), xa = s?.remote?.on ? await server('GET', '/api/xa') : null;   // the link holds the key: the server gives it to requests made on this machine only
    return { ...chung, viewer: s ? { running: true, url: s.url, windows: s.windows, pageWindows: s.pages, remote: xa?.on ? { on: true, url: xa.url } : { on: false } } : { running: false, start: 'open_viewer' },
      projects: cua.map(d => d.duong), ...hai(cua), mayUse: S.ROOTS,
      ...(khac.length ? { otherMachines: { note: 'How many pages the AIs on the owner\'s other machines have in this DOC.LAB, per machine: waiting for the owner, and sent back by the owner. They are not jobs of this machine, and the tools here do not read them: the AI on each machine reads the answers to its own pages. When the owner brings you a message about one of them, tell them it belongs to the AI on that machine.', machines: cacMay(khac) } } : {}) };
  },
  async get_guide({ section }) {
    const md = await fsp.readFile(path.join(S.APP_ROOT, 'rules', 'doc-rules.md'), 'utf8');
    if (!section) return md;
    const parts = md.split(/\n(?=## )/), hit = parts.filter(p => p.split('\n')[0].toLowerCase().includes(section.toLowerCase()));
    return hit.length ? hit.join('\n') : `No heading contains "${section}". Headings:\n${parts.map(p => p.split('\n')[0]).join('\n')}`;
  },
  async list_jobs(args) {
    const project = cuaMayNay(await projectOf(args)), jobs = await S.listViec(project);
    return { project, folder: 'docs/trang', jobs: jobs.map(v => ({ job: v.id, title: v.ten, startedAt: v.tao, rounds: v.vong.map(roundOut) })), ...(jobs.length ? {} : { note: 'No job yet. create_round with job_title starts one.' }) };
  },
  async create_round(args) {
    const project = await projectOf(args);
    const r = await S.createRound(project, { viec: args.job, tenViec: args.job_title, ten: args.title, noiDung: await pageOf(args, project) });
    return { ...r, ...(await len(project, r.job)), next: 'Tell the owner in chat what this page is for. Call open_viewer if they are waiting for it. When they say they have answered: get_answers.' };
  },
  async add_option(args) {
    const project = await projectOf(args), p = await phu(), het = p?.hanChot();
    if (p) await p.dongBoViec(project, args.job, true, het);   // the owner may have sent their answers on the main machine since the last look
    const r = await S.addOption(project, args.job, args.tab, args.option);
    return { ...r, ...(p ? { mainMachine: await p.dongBoViec(project, args.job, false, het) } : {}), next: 'Tell the owner in chat which question has a new option.' };
  },
  async add_html(args) { const project = await projectOf(args), r = await S.addHtml(project, { viec: args.job, tenViec: args.job_title, ten: args.title, tep: args.file }); return { ...r, ...(await len(project, r.job)) }; },
  async get_answers(args) {
    const project = cuaMayNay(await projectOf(args)), p = await phu(), m = p ? await p.dongBoViec(project, args.job, true) : null;   // the answers are on the main machine: fetched first
    const tl = await S.traLoiChoAI(project, args.job, args.round);
    // The AI of this Claude Code session has now read this sending of the answers: the wake-up hook (app/cho-gui.mjs) does not wake it for it again.
    if (tl.sentAt && process.env.CLAUDE_CODE_SESSION_ID) await import('./cho-gui.mjs').then(c => c.ghiDaBao(process.env.CLAUDE_CODE_SESSION_ID, project, args.job, tl.round, Date.parse(tl.sentAt))).catch(() => {});
    // On a máy phụ, the waiting side (app/cho-ai.mjs) does not post about this sending into the T3 Code thread either.
    if (tl.sentAt && p) await p.ghiDaDoc(project, args.job, tl.round, Date.parse(tl.sentAt)).catch(() => {});
    return { ...tl, ...(m ? { mainMachine: m } : {}) };
  },
  async get_round(args) {
    const project = cuaMayNay(await projectOf(args)), meta = await S.readViec(project, args.job);
    const r = await S.readVong(project, args.job, args.round ?? meta.vong.at(-1).so);
    const out = { project, job: args.job, round: r.vong.so, title: r.vong.ten, kind: r.vong.loai === 'trang' ? 'page' : 'html', status: STATUS[r.tinhTrang], newestRound: r.moiNhat };
    if (r.vong.loai !== 'trang') return { ...out, file: S.rel(project, S.vongFile(project, args.job, r.vong.so, 'html')) };
    const tabs = r.noiDung.tab;
    if (args.tab != null && args.tab !== '') { // one tab in full: by id, else by position counted from 1
      const want = String(args.tab).trim(), t = tabs.find(x => x.id === want) || (/^\d+$/.test(want) ? tabs[Number(want) - 1] : null);
      if (!t) throw new S.DocError(`round ${r.vong.so} of job "${args.job}" has no tab "${want}". Its tabs: ${tabs.map((x, k) => `${k + 1} "${x.id}" (${x.nhan})`).join(', ')}. Pass an id or a position.`, 'NOT_FOUND');
      return { ...out, tab: t };
    }
    if (args.full) return { ...out, content: r.noiDung };
    return { ...out, tabs: tabs.map(t => ({ id: t.id, label: t.nhan, title: t.ten, ...(t.pa ? { options: t.pa.map((p, k) => `${S.tenPA(t, k)}: ${p.ten}${p.moi ? ' (added later)' : ''}`) } : { blocks: t.khoi.length }) })) };
  },
  async open_viewer(args) {
    const project = await projectOf(args);
    if (!fs.existsSync(S.trangDir(project))) throw new S.DocError(`${project} has no pages yet (no docs/trang): write one with create_round first`, 'NOT_FOUND');
    let round = null;
    if (args.job) { const meta = await S.readViec(project, args.job); if (args.round != null) { round = S.checkSo(args.round); if (!meta.vong.some(v => v.so === round)) throw new S.DocError(`job "${args.job}" has no round ${round}`, 'NOT_FOUND'); } }
    const p = await phu();
    if (p) return p.moTrang(project, args.job ?? null, round, openInBrowser);   // no window and no server on this machine: the page opens where the main machine shows it
    // Windows: a machine installed as a secondary that has not joined a main machine yet has no window to show the page in. Nothing
    // is started there (a server somebody runs there by hand is used as on any system).
    if (process.platform === 'win32' && !process.env.DOCLAB_LAUNCH && kieuPhu() && !(await viewer())) throw new S.DocError('This machine is set up as a secondary DOC.LAB machine and has not joined the DOC.LAB of a main machine yet, so there is nowhere to show the page. It is saved in the project folder. Join this machine first: doc-lab cai-dat noi <tên máy chính> (the pages written here go up then).');
    await S.rememberProject(project);
    const launcher = findLauncher(), serverFile = path.join(S.APP_ROOT, 'app', 'server.mjs'), page = `http://127.0.0.1:${S.PORT}/`;
    const byHand = launcher ? (process.platform === 'win32' && !process.env.DOCLAB_LAUNCH ? 'doc-lab' : `"${launcher[0]}"`) : `node "${serverFile}"  (then open ${page} in a browser)`;
    const start = async () => {
      let s = await viewer();
      if (s && s.windows) return s;
      if (Date.now() - launchedAt > 30000) {
        launchedAt = Date.now();
        if (launcher) detached(launcher[0], launcher[1]);
        else {
          if (!s) { detached(process.execPath, [serverFile]); for (let i = 0; i < 40 && !s; i++) { await pause(250); s = await viewer(); } }
          if (!s) throw new S.DocError(`DOC.LAB did not start on port ${S.PORT}. Ask the owner to run: ${byHand}`);
          openInBrowser(page);
        }
      }
      for (let i = 0; i < 60; i++) { await pause(300); s = await viewer(); if (s && s.windows) break; }
      if (!s) throw new S.DocError(`DOC.LAB did not start on port ${S.PORT}. Ask the owner to run: ${byHand}`);
      if (s.windows) launchedAt = 0; // the window arrived: if the owner closes it, the next call may open one again at once
      return s;
    };
    opening ||= start().catch(e => { launchedAt = 0; throw e; }).finally(() => { opening = null; });
    const s = await opening;
    const shown = await server('POST', '/api/mo', { duAn: project, viec: args.job ?? null, vong: round });
    if (!shown || shown.error) throw new S.DocError(`DOC.LAB is running at ${page} but did not open ${project}: ${shown?.error || 'no answer'}. If it says the project is outside its folders, the window was started with another DOCLAB_ROOTS than this tool: ask the owner to stop DOC.LAB, then call open_viewer again.`);
    return { project, ...(args.job ? { job: args.job } : {}), ...(round ? { round } : {}), url: s.url, windows: s.windows, note: s.windows ? 'The window shows this page now.' : `The app is running but no window connected yet; the owner can open ${page} in a browser, or run: ${byHand}` };
  },
};

export async function callTool(name, args) {
  const impl = IMPL[name];
  if (!impl) return { isError: true, content: [{ type: 'text', text: `unknown tool ${name}. Tools: ${Object.keys(IMPL).join(', ')}` }] };
  try {
    const r = await impl(args || {});
    // On a máy phụ every tool call, once done (a page it wrote is on disk), makes sure the waiting side runs (app/cho-ai.mjs): it
    // brings the owner's answers down and tells the AI when the owner sends them. It ends by itself when no page waits.
    const p = await phu();
    if (p) await p.batCho().catch(() => {});
    return { content: [{ type: 'text', text: typeof r === 'string' ? r : JSON.stringify(r, null, 1) }] };
  } catch (e) { return { isError: true, content: [{ type: 'text', text: e instanceof S.DocError ? e.message : `DOC.LAB error: ${e.stack || e}` }] }; }
}
