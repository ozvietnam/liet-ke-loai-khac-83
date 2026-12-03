// Cổng máy cho ket-qua/phan-N.jsonl (QT 2/12). Dùng: node kiem.mjs 1|2|3   (không số = kiểm cả 3 phần)
import fs from "node:fs";
const doc = (f) => fs.readFileSync(f, "utf8").split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
const cau = new Map();
for (const f of ["bieu", "chuong", "phan", "nhom", "sen"]) for (const c of doc(`luat/${f}.jsonl`)) cau.set(c.id, c.text);
const tatCa = doc("muc.jsonl");
const phans = process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3];
const loi = []; let tongMuc = 0, tongDa = 0;
const dong = (m) => (String(m || "").match(/^gemini-4-([a-z]+)-(high|max|xhigh)/) || [])[1];
const kiemCanCu = (o, ds) => {
  if (!Array.isArray(ds) || !ds.length) { loi.push(`${o}: thiếu canCu`); return; }
  for (const c of ds) {
    const t = cau.get(c.idCau);
    if (t === undefined) loi.push(`${o}: idCau "${c.idCau}" không có trong luat/`);
    else if (!c.trich || !t.includes(c.trich)) loi.push(`${o}: trich không nằm nguyên văn trong câu ${c.idCau}`);
  }
};
const kiemHang = (o, h, m) => {
  if (!h.ten || String(h.ten).length < 3) loi.push(`${o}: thiếu ten hàng`);
  if (!h.moTa) loi.push(`${o}: thiếu moTa (đặc điểm làm hàng rơi vào dòng này)`);
  kiemCanCu(o, h.canCu);
  const can = new Set(m.anhEm.map((a) => a.id));
  const co = new Set((h.viSaoKhongThuocAnhEm || []).map((v) => v.anhEm));
  for (const a of can) if (!co.has(a)) loi.push(`${o}: thiếu viSaoKhongThuocAnhEm cho anh em ${a}`);
  for (const v of h.viSaoKhongThuocAnhEm || []) {
    if (!can.has(v.anhEm)) loi.push(`${o}: anhEm "${v.anhEm}" không phải anh em của dòng này`);
    if (!v.lyDo) loi.push(`${o}: viSaoKhongThuocAnhEm ${v.anhEm} thiếu lyDo`);
  }
};
for (const p of phans) {
  const muc = new Map(tatCa.filter((m) => m.phan === p).map((m) => [m.id, m]));
  tongMuc += muc.size;
  const f = `ket-qua/phan-${p}.jsonl`;
  if (!fs.existsSync(f)) { loi.push(`chưa có ${f}`); continue; }
  const da = new Set();
  for (const [i, r] of doc(f).entries()) {
    const o = `${f} dòng ${i + 1} (${r.id})`; const m = muc.get(r.id);
    if (!m) { loi.push(`${o}: id không thuộc phần ${p} trong muc.jsonl`); continue; }
    if (da.has(r.id)) loi.push(`${o}: id trùng`); da.add(r.id);
    if (r.so !== m.so) loi.push(`${o}: so phải chép đúng từ muc.jsonl`);
    if (!dong(r.moHinh)) loi.push(`${o}: moHinh phải là gemini-4-<dòng>-high`);
    if (!Array.isArray(r.hang)) loi.push(`${o}: thiếu hang[]`);
    else if (r.khongCoHangCuThe === true) { if (!r.lyDo) loi.push(`${o}: khongCoHangCuThe cần lyDo`); }
    else if (r.hang.length < 2) loi.push(`${o}: cần ít nhất 2 hàng cụ thể (hoặc khongCoHangCuThe:true + lyDo)`);
    for (const [j, h] of (r.hang || []).entries()) kiemHang(`${o} hàng ${j + 1}`, h, m);
    if (r.phanBien !== undefined) {
      const pb = r.phanBien || {};
      if (!dong(pb.nguoiPhanBien)) loi.push(`${o}: phanBien.nguoiPhanBien phải là gemini-4-<dòng>-high`);
      else if (dong(pb.nguoiPhanBien) === dong(r.moHinh)) loi.push(`${o}: người phản biện phải khác dòng người soạn`);
      if (!["GIU", "SUA"].includes(pb.ketLuan)) loi.push(`${o}: phanBien.ketLuan phải là GIU hoặc SUA`);
      if (!pb.lyDo) loi.push(`${o}: phanBien thiếu lyDo`);
      const ten = new Set((r.hang || []).map((h) => h.ten));
      for (const b of pb.boHang || []) if (!ten.has(b.ten) || !b.lyDo) loi.push(`${o}: phanBien.boHang "${b.ten}" phải trùng tên một hàng và có lyDo`);
      for (const [j, h] of (pb.hangThem || []).entries()) kiemHang(`${o} hàng thêm ${j + 1}`, h, m);
      if (pb.ketLuan === "SUA" && !((pb.boHang || []).length || (pb.hangThem || []).length)) loi.push(`${o}: SUA phải có boHang hoặc hangThem`);
    }
    if (r.chotNguoiDoc !== undefined) {
      const c = r.chotNguoiDoc || {};
      if (dong(c.nguoiChot) !== dong(r.moHinh)) loi.push(`${o}: chotNguoiDoc.nguoiChot phải cùng dòng người soạn (${r.moHinh})`);
      if (typeof c.dongYPhanBien !== "boolean" || !c.lyDo) loi.push(`${o}: chotNguoiDoc cần dongYPhanBien (true/false) và lyDo`);
      if (r.phanBien === undefined) loi.push(`${o}: chưa có phanBien thì chưa chốt`);
    }
  }
  tongDa += da.size;
}
console.log(`phần ${phans.join(",")}: ${tongDa}/${tongMuc} mục, ${loi.length} lỗi`);
for (const l of loi.slice(0, 40)) console.log("  ✗ " + l);
process.exit(loi.length || tongDa < tongMuc ? 1 : 0);
