// Chạy mọi phép thử của DOC.LAB, lần lượt từng bộ. Mọi bộ chạy trên dự án giả ở ~/DataRam/doc-lab-thu, cổng 8163 tới 8168;
// bộ cài thì chạy trên một máy giả, cổng 8170; bộ nhiều máy trên vài máy giả, cổng 8171 tới 8179; bộ máy phụ Windows chạy ở đây
// theo kiểu giả lập (cổng 8169 và 8175; kiểu Windows thật chỉ chạy trên một máy Windows: xem đầu file cong-cu/thu-windows.mjs).
//   node cong-cu/thu.mjs            mã thoát 0 khi mọi bộ đạt
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { GOC } from './chung.mjs';

const BO = ['thu-kho.mjs', 'thu-cho-gui.mjs', 'thu-may-chu.mjs', 'thu-trang.mjs', 'thu-cua-so.mjs', 'thu-keo-tha.mjs', 'thu-man-hep.mjs', 'thu-cai-dat.mjs', 'thu-nhieu-may.mjs', 'thu-windows.mjs'];
let hong = 0;
for (const b of BO) {
  const r = spawnSync(process.execPath, [path.join(GOC, 'cong-cu', b)], { stdio: 'inherit', timeout: 240000 });
  if (r.status !== 0) { hong++; console.log(`  (bộ ${b} kết thúc với mã ${r.status ?? r.signal})`); }
}
console.log(hong ? `CÓ ${hong} BỘ HỎNG trên ${BO.length} bộ.` : `Cả ${BO.length} bộ phép thử đều đạt.`);
process.exit(hong ? 1 : 0);
