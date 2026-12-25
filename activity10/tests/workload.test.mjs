/* หน่วยทดสอบ — ภาระงานของแต่ละคนก่อนมอบหมาย (assets/ecmis-workload.js) + ผู้รับผิดชอบสำนวน (caseOwner)
   Run: node activity10/tests/workload.test.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";

const store = {};
globalThis.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => {
    store[k] = String(v);
  },
  removeItem: (k) => {
    delete store[k];
  },
};
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");
const sandbox = { localStorage: globalThis.localStorage };
new Function("window", read("../assets/ecmis-activity10.js"))(sandbox);
new Function("window", read("../assets/ecmis-workload.js"))(sandbox);
const A = sandbox.Activity10;
const W = sandbox.ECMISWorkload;

let passed = 0;
const t = (name, fn) => {
  fn();
  passed++;
  console.log("  ✓ " + name);
};

const TODAY = "2026-12-24";
const NAT = "นายณัฐพล บัวทุม (นิติกรชำนาญการพิเศษ)";
const NIT = "นางสาวนิติพร มีไพฑูรย์ (นิติกรชำนาญการ)";
const base = { statusCode: "DRAFTING_OPINION", assignedRole: "legal_officer", dueDate: "2027-02-01", title: "ก" };
const kase = (o) => Object.assign({}, base, o);

console.log("ชื่อคนเดียวกันเขียนต่างกัน");
t("มี/ไม่มีตำแหน่งในวงเล็บ นับเป็นคนเดียวกัน", () => {
  assert.equal(W.personKey(NAT), W.personKey("นายณัฐพล  บัวทุม"));
  assert.notEqual(W.personKey(NAT), W.personKey(NIT));
  assert.equal(W.personKey(null), "");
});

console.log("ผู้รับผิดชอบสำนวน แยกจากผู้ถืองาน");
t("อยู่ที่นิติกร → ผู้ถืองานคือผู้รับผิดชอบ", () => {
  assert.equal(A.caseOwnerOf(kase({ officer: NAT })), NAT);
});
t("อยู่ที่ ผอ./ธุรการ → ใช้ชื่อนิติกรที่เคยรับมอบหมาย ไม่ใช่ผู้ถืองาน", () => {
  const c = kase({ officer: "นายนภัส สอนดี", assignedRole: "dir_legal", caseOwner: NIT });
  assert.equal(A.caseOwnerOf(c), NIT);
  assert.equal(A.caseOwnerOf(kase({ officer: "นายนภัส สอนดี", assignedRole: "dir_legal", assignedLawyers: [NAT, NIT] })), NIT);
});
t("ยังไม่มอบหมาย → ไม่มีผู้รับผิดชอบ", () => {
  assert.equal(A.caseOwnerOf(kase({ officer: "นายนภัส สอนดี", assignedRole: "dir_legal" })), "");
});
t("มอบหมายจากหน้า 05 บันทึกผู้รับผิดชอบสำนวน", () => {
  const id = "คดี-100002/2569";
  A.forwardToLegalOfficer(id, NIT, "", "2027-01-15");
  assert.equal(A.getCaseById(id).caseOwner, NIT);
});
t("ส่งกลับจากหน้า 14 กลับไปหาผู้รับผิดชอบคนเดิม ไม่ใช่ชื่อตั้งต้น", () => {
  const id = "คดี-100005/2569";
  A.updateCase(id, { statusCode: "PENDING_GROUP_FINAL_REVIEW", officer: "นายอานนท์ ชินประชา", assignedRole: "group_director", caseOwner: NIT });
  const item = A.submitGroupDirectorFinalReview(id, { decision: "RETURN", notes: "แก้" });
  assert.equal(item.officer, NIT);
});

console.log("นับภาระงาน");
const people = [NAT, NIT];
const cases = [
  kase({ id: "1", officer: NAT, dueDate: "2026-12-20" }),
  kase({ id: "2", officer: "นายณัฐพล บัวทุม", dueDate: "2026-12-30" }),
  kase({ id: "3", officer: "นายนภัส สอนดี", assignedRole: "dir_legal", caseOwner: NAT, dueDate: "2026-12-26" }),
  kase({ id: "4", officer: NAT, statusCode: "L3_CLOSED" }),
  kase({ id: "5", officer: "นางกานดา รักษ์ธรรม", assignedRole: "admin_legal" }),
];
t("แยกงานที่ค้างอยู่กับสำนวนที่รับผิดชอบ และไม่นับเรื่องที่ปิดแล้ว", () => {
  const [nat, nit] = W.summarize(cases, people, TODAY);
  assert.deepEqual([nat.holding, nat.owned], [2, 3]);
  assert.deepEqual([nit.holding, nit.owned], [0, 0]);
});
t("เกินกำหนด / ใกล้ครบกำหนด (ภายใน 7 วัน) ไม่นับซ้อนกัน", () => {
  const [nat] = W.summarize(cases, people, TODAY);
  assert.deepEqual([nat.overdue, nat.dueSoon], [1, 2]);
});
t("รายการสำนวนเรียงตามวันครบกำหนด และมีข้อมูลครบ", () => {
  const [nat] = W.summarize(cases, people, TODAY);
  assert.deepEqual(nat.cases.map((c) => c.id), ["1", "3", "2"]);
  assert.equal(nat.cases[0].state, "overdue");
  assert.equal(nat.cases[1].isHolding, false);
});
t("ใช้กำหนดส่งที่ ผอ. ตั้งให้ ก่อนวันครบกำหนดของสำนวน และทนวันที่ผิดรูปแบบ", () => {
  const list = [kase({ id: "7", officer: NIT, officerDeadline: "2026-12-01" }), kase({ id: "8", officer: NIT, dueDate: "-" })];
  const nit = W.summarize(list, people, TODAY)[1];
  assert.equal(nit.overdue, 1);
  assert.equal(nit.cases[1].due, "");
});
t("สำนวนเลขซ้ำนับครั้งเดียว", () => {
  const nat = W.summarize([cases[0], cases[0]], people, TODAY)[0];
  assert.equal(nat.owned, 1);
});

console.log("ข้อมูลตัวอย่างในระบบ");
t("นิติกรทั้ง 3 คนมีภาระงานให้ดู", () => {
  delete store[Object.keys(store)[0]];
  const s = W.summarize(A.getCases(), [NAT, NIT, "นายปติคุณ อู่ตะเภา (นิติกรชำนาญการ)"], TODAY);
  s.forEach((p) => assert.ok(p.owned > 0, p.name));
});

console.log(`\n${passed} tests passed`);
