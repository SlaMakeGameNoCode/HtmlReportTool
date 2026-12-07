// Đo trên máy thử: nhiều tiến trình cùng ghi vào một dự án, với từng chỗ "thử lại" của app/store.mjs bị bỏ đi: bao nhiêu lời gọi hỏng
// vì lỗi của hệ thống file, và hỏng vì lỗi gì. Kết quả nối vào kq/do-khoa.log. Chỉ để đo. File này chỉ nằm trên các nhánh thu-windows/...
//   node .github/do-khoa.cjs <nhãn>
const { spawn } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
const nhan = process.argv[2], KQ = path.join(process.env.RUNNER_TEMP, 'kq'), GOC = path.join(require('node:os').homedir(), 'DataRam', `do-khoa-${nhan}`);   // cùng ổ đĩa với thư mục thử của các bộ
fs.mkdirSync(KQ, { recursive: true });
const CU_DOI_TEN = ["try { await kienTri(() => fsp.rename(tmp, file)); }", "try { await fsp.rename(tmp, file); }"], CU_KHOA = ["if (e.code !== 'EEXIST' && !lai(e)) throw e;", "if (e.code !== 'EEXIST') throw e;"], CU_NHA = ["try { return await fn(); } finally { await kienTri(() => fsp.rm(lock, { force: true })); }", "try { return await fn(); } finally { await fsp.rm(lock, { force: true }); }"];
const KIEU = [['đủ cả ba chỗ thử lại (mã của bản này)', []], ['bỏ thử lại lúc đổi tên file', [CU_DOI_TEN]], ['bỏ việc coi "không được phép" là khoá đang bị giữ', [CU_KHOA]], ['bỏ thử lại lúc nhả khoá', [CU_NHA]], ['bỏ cả ba, như bản 0.4.2', [CU_DOI_TEN, CU_KHOA, CU_NHA]]];
const TEP = 'app/store.mjs', goc = fs.readFileSync(TEP, 'utf8'), MAU = JSON.parse(fs.readFileSync('cong-cu/mau-trang.json', 'utf8'));
const goi = (env, thamSo) => new Promise(xong => {
  const p = spawn(process.execPath, ['app/cli.mjs', 'create_round', JSON.stringify(thamSo)], { env, stdio: ['ignore', 'pipe', 'pipe'] }), hen = setTimeout(() => p.kill(), 90000);
  let loi = ''; p.stdout.on('data', () => {}); p.stderr.on('data', d => { loi += d; });
  p.on('error', e => { clearTimeout(hen); xong({ ma: null, loi: e.message }); }); p.on('close', ma => { clearTimeout(hen); xong({ ma, loi }); });
});
(async () => {
  const ra = [];
  for (let n = 0; n < KIEU.length; n++) {
    const [ten, doi] = KIEU[n]; let c = goc;
    for (const [tu, den] of doi) { if (c.split(tu).length !== 2) throw new Error(`không áp được: ${tu}`); c = c.replace(tu, den); }
    fs.writeFileSync(TEP, c);
    const d = path.join(GOC, String(n)), duAn = path.join(d, 'du-an'); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(duAn, { recursive: true });
    const env = { ...process.env, DOCLAB_DATA: path.join(d, 'du-lieu'), DOCLAB_ROOTS: d, DOCLAB_PORT: '8179', DOCLAB_IDLE_MIN: '0' };
    const dem = { xong: 0, ban: 0, hong: 0 }, loiLa = new Map(), t = Date.now();
    await goi(env, { project: duAn, job_title: 'Chung', content: MAU });
    for (let k = 0; k < 8; k++) {
      const lo = [...Array.from({ length: 8 }, (_, i) => goi(env, { project: duAn, job_title: `Việc ${k}-${i}`, content: MAU })), ...Array.from({ length: 6 }, (_, i) => goi(env, { project: duAn, job: 'chung', title: `Vòng ${k}-${i}`, content: MAU }))];
      for (const r of await Promise.all(lo)) {
        if (r.ma === 0) dem.xong++;
        else if (/is being written by something else; try again/.test(r.loi)) dem.ban++;
        else { dem.hong++; const m = (r.loi.match(/\bE[A-Z]{3,}: [^,\n]*(?:, [a-z]+)?/) || [r.loi.trim().split('\n')[0].slice(0, 100) || `mã ${r.ma}, không lời nào`])[0]; loiLa.set(m, (loiLa.get(m) || 0) + 1); }
      }
    }
    const thua = [path.join(d, 'du-lieu'), path.join(duAn, 'docs')].flatMap(x => { try { return fs.readdirSync(x, { recursive: true }).map(String); } catch { return []; } }).filter(x => /\.(lock|tmp)$/.test(x)).length;
    ra.push(`${nhan} (node ${process.version}) · ${ten}: ${dem.xong + dem.ban + dem.hong} lời gọi (8 lượt, mỗi lượt 8 việc mới và 6 vòng mới của một việc, cùng lúc), ${dem.xong} xong, ${dem.ban} được bảo gọi lại, ${dem.hong} hỏng${dem.hong ? ` (${[...loiLa].map(([k, v]) => `${v} × ${k}`).join('; ')})` : ''}; ${thua} file khoá hoặc file tạm còn lại; ${Math.round((Date.now() - t) / 1000)} giây`);
    console.log(ra.at(-1));
  }
  fs.writeFileSync(TEP, goc);
  fs.appendFileSync(path.join(KQ, 'do-khoa.log'), ra.join('\n') + '\n');
})().catch(e => { fs.writeFileSync(TEP, goc); const d = `${nhan} · HỎNG: ${e.stack}`; fs.appendFileSync(path.join(KQ, 'do-khoa.log'), d + '\n'); console.log(d); });
