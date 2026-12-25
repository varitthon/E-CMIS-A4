/* หน่วยทดสอบ — เส้นทางเสนอผ่านธุรการผู้บริหาร แฟ้มทะเบียน และแบบเอกสารรายขั้น (2026-12-25)
   รัน: node tests/exec-route.test.mjs */
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (p) => readFileSync(ROOT + p, "utf8");
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
globalThis.window = globalThis;
globalThis.ECMIS = { ROLES: ["exec_admin", "assist_sg", "deputy_sg", "secgen", "admin_legal"].map((id) => ({ id, name: id, title: id })) };
["assets/ecmis-activity10.js", "assets/ecmis-exec-route.js"].forEach((f) => new Function(read(f))());
const A = globalThis.Activity10;
const E = globalThis.ECMISExec;
let passed = 0;
const t = (name, fn) => { fn(); passed += 1; console.log("  ok " + name); };
const enter = (from, status) => {
  A.updateCase(from, { statusCode: status, assignedRole: "admin_legal" });
  return A.getCaseById(from);
};

t("รหัสสำนวนตัวอย่างไม่ซ้ำกัน", () => {
  const ids = A.getCases().map((c) => c.id);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});
t("เข้าสถานะเสนอผู้บริหาร → ธุรการผู้บริหารรับเรื่องก่อน", () => {
  const c = enter("คดี-100004/2569", "PENDING_DEPUTY_SG");
  assert.deepEqual([c.execRoute.point, c.execRoute.stage, c.assignedRole], ["OPINION_TO_BOARD", "RECEIVE", "exec_admin"]);
  assert.ok(E.canAct(c, "exec_admin") && !E.canAct(c, "deputy_sg"));
});
t("ธุรการเลือกผู้เสนอได้คนเดียว คนที่ไม่ถูกเลือกดำเนินการไม่ได้", () => {
  E.receive("คดี-100004/2569", { receiveNo: "2569/1", receiveDate: "2026-12-25", proposerRole: "assist_sg", notes: "" });
  const c = A.getCaseById("คดี-100004/2569");
  assert.deepEqual([c.execRoute.stage, c.assignedRole], ["PROPOSE", "assist_sg"]);
  assert.ok(E.canAct(c, "assist_sg") && !E.canAct(c, "deputy_sg") && !E.canAct(c, "secgen"));
});
t("ทุกหน้าในตารางเอกสารมีไฟล์จริง", () => {
  const names = (f) => [...read(f).matchAll(/^ {4}"([\w-]+)": [{[]/gm)].map((m) => m[1]);
  const all = names("assets/ecmis-step-doc.js").concat(names("assets/ecmis-original-doc.js"));
  assert.ok(all.length > 50);
  assert.deepEqual(all.filter((n) => !existsSync(ROOT + n + ".html")), []);
});
console.log(passed + " passed");
