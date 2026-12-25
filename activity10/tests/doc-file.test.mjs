/* หน่วยทดสอบ — ตั้งค่าแฟ้ม/ชื่อเอกสารตอนออกเลขสารบรรณ (assets/ecmis-doc-file.js)
   Run: node activity10/tests/doc-file.test.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");
const saved = {};
const sandbox = {
  Activity10: {
    getCaseById: (id) => (id === "c1" ? { id: "c1", docFiling: { old: { folder: "ก" } } } : null),
    updateCase: (id, patch) => Object.assign(saved, { id, patch }),
  },
};
new Function("window", read("../assets/ecmis-doc-file.js"))(sandbox);
const F = sandbox.ECMISDocFile;

let passed = 0;
const t = (name, fn) => {
  fn();
  passed++;
  console.log("  ✓ " + name);
};

t("เลขส่งและเลขรับมีรายการแฟ้มคนละชุด", () => {
  assert.ok(F.FOLDERS.send.length > 1 && F.FOLDERS.receive.length > 1);
  assert.equal(F.FOLDERS.send.some((f) => F.FOLDERS.receive.includes(f)), false);
});
t("ค่าตั้งต้นใช้ได้ทันที ไม่ต้องกรอก", () => {
  const s = F.resolve("send", {}, {});
  assert.equal(s.folder, F.FOLDERS.send[0]);
  assert.ok(F.resolve("receive", {}, {}).folder);
});
t("ค่าที่ผู้ใช้แก้มาก่อนค่าตั้งต้น ค่าว่างกลับไปใช้ค่าตั้งต้น", () => {
  const d = { folder: F.FOLDERS.send[1], name: "ตั้งต้น", to: "รองเลขาธิการ" };
  const s = F.resolve("send", d, { name: "  แก้แล้ว ", to: " " });
  assert.deepEqual([s.folder, s.name, s.to], [F.FOLDERS.send[1], "แก้แล้ว", "รองเลขาธิการ"]);
});
t("แฟ้มที่ไม่อยู่ในรายการถูกปฏิเสธ กลับไปใช้แฟ้มตั้งต้น", () => {
  assert.equal(F.resolve("send", {}, { folder: "แฟ้มปลอม" }).folder, F.FOLDERS.send[0]);
});
t("เลขรับไม่มีช่องส่งถึง", () => {
  assert.equal("to" in F.resolve("receive", { to: "x" }, { to: "y" }), false);
});
t("ข้อความสรุปใต้ช่องเลข", () => {
  assert.equal(F.summaryText("send", { folder: "ก", name: "ข", to: "ค" }), "แฟ้ม: ก · ชื่อเอกสาร: ข · ส่งถึง: ค");
  assert.equal(F.summaryText("receive", { folder: "ก", name: "" }), "แฟ้มปลายทาง: ก");
});
t("บันทึกลงสำนวนโดยไม่ทับค่าของเลขอื่น", () => {
  F.save("c1", "in_no", { kind: "send", folder: "ก", name: "ข", no: "2569/1" });
  assert.equal(saved.patch.docFiling.in_no.no, "2569/1");
  assert.equal(saved.patch.docFiling.old.folder, "ก");
});

/* ช่องเลขในหน้า — DOM จำลองเท่าที่ attach ใช้ */
const el = () => ({
  dataset: {}, classList: { add() {} }, children: [],
  setAttribute() {}, addEventListener() {}, appendChild(n) { this.children.push(n); }, closest: () => null,
});
const mountPage = (inputs) => {
  const writes = [];
  let kase = { id: "c1", docFiling: {} };
  const byId = Object.fromEntries(inputs.map((i) => [i.id, i]));
  const page = {
    Activity10: {
      getCaseById: () => kase,
      updateCase: (id, patch) => { kase = { ...kase, ...patch }; writes.push(id); },
    },
  };
  globalThis.document = {
    readyState: "complete",
    createElement: el,
    getElementById: (id) => byId[id] || null,
    querySelectorAll: () => inputs.filter((i) => i.dataset.docFile),
  };
  new Function("window", read("../assets/ecmis-doc-file.js"))(page);
  return { F: page.ECMISDocFile, filing: () => kase.docFiling, writes };
};
const docInput = (id, value, dataset) => ({ ...el(), id, value, dataset, parentNode: el() });

t("ผู้รับตั้งต้นใช้ข้อความจาก data-doc-file-to-text เมื่อไม่มีช่องผู้รับ", () => {
  const p = mountPage([docInput("in_no", "1", { docFile: "send", docFileToText: "กองบริหารคดี" })]);
  assert.equal(p.F.read("in_no").to, "กองบริหารคดี");
});
t("ช่องผู้รับแบบตัวเลือก ใช้ข้อความ ไม่ใช้รหัส", () => {
  const to = { ...el(), id: "sel", tagName: "SELECT", value: "secgen", selectedIndex: 0, options: [{ textContent: "เลขาธิการ" }] };
  const p = mountPage([docInput("in_no", "1", { docFile: "send", docFileTo: "sel" }), to]);
  assert.equal(p.F.read("in_no").to, "เลขาธิการ");
});
t("commitAll บันทึกทุกช่องที่มีเลข แยกตามขั้นตอน ไม่ทับกัน", () => {
  const no = docInput("in_no", "ปป 0003/1", { docFile: "send" });
  const p = mountPage([no, docInput("in_empty", "", { docFile: "receive" })]);
  p.F.commitAll("c1", "S1");
  no.value = "ปป 0003/2";
  p.F.commitAll("c1", "S2");
  assert.deepEqual(Object.keys(p.filing()), ["S1:in_no", "S2:in_no"]);
  assert.deepEqual([p.filing()["S1:in_no"].no, p.filing()["S2:in_no"].no], ["ปป 0003/1", "ปป 0003/2"]);
});

console.log(`\n${passed} tests passed`);
