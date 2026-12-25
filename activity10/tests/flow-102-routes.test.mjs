/* หน่วยทดสอบ — เส้นทางคำขอเปิดเผยข้อมูลข่าวสารและอุทธรณ์ตามผัง V1.0.26 (2026-12-25)
   รัน: node tests/flow-102-routes.test.mjs */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (p) => readFileSync(ROOT + p, "utf8");
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
globalThis.window = globalThis;
globalThis.ECMIS = { ROLES: ["exec_admin", "assist_sg", "deputy_sg", "secgen", "admin_legal"].map((id) => ({ id, name: id, title: id })) };
["ecmis-activity10", "ecmis-exec-route", "ecmis-10-2", "ecmis-10-2-appeal"].forEach((f) => new Function(read(`assets/${f}.js`))());
const { Activity10: A, Activity102: R, ECMISExec: E, ECMISAppeal: P } = globalThis;

const CUT_PAGES = {
  "10-2-02-group-director-assign": "10-2-03",
  "10-2-10-legal-admin-receive-outcome": "10-2-25",
  "10-2-15-secretariat-deny-memo": "10-2-11",
  "10-2-16-legal-director-deny-propose": "10-2-13",
  "10-2-17-legal-admin-deny-dispatch-committee": "10-2-14",
  "10-2-22-secretariat-close-memo": "10-2-11",
  "10-2-23-legal-director-close-propose": "10-2-13",
  "10-2-24-legal-admin-close-dispatch": "10-2-14",
  "10-2-37-group-director-notice-review": "10-2-13",
};
/* สถานะที่รอ → หน้าที่ทำงาน (ตามกล่องในผัง) */
const EXPECTED = {
  L2_PENDING_DIRECTOR_ASSIGN: "10-2-01", L2_PENDING_SECRETARIAT_OPINION: "10-2-03", L2_PENDING_SUBCOMMITTEE: "10-2-06",
  L2_PENDING_DIRLEGAL_OPINION: "10-2-08", L2_PENDING_DISPATCH: "10-2-09", L2_PENDING_DEPUTY_SG_OPINION: "10-2-32",
  L2_PENDING_SECGEN_OPINION: "10-2-31", L2_SECGEN_RESOLVED: "10-2-25", L2_PENDING_COMMITTEE_DIRECTOR_OPINION: "10-2-27",
  L2_PENDING_COMMITTEE_DIRECTOR_OPINION_APPROVED: "10-2-26", L2_PENDING_COMMITTEE_DISPATCH: "10-2-29",
  L2_PENDING_NOTICE_DRAFT: "10-2-11", L2_PENDING_NOTICE_SIGN: "10-2-13", L2_PENDING_NOTICE_DISPATCH: "10-2-14", L2_PENDING_UNIT_NOTIFY: "10-2-38",
  L2_PENDING_APPEAL_INTAKE_DISTRICT: "10-2-appeal-01b", L2_PENDING_APPEAL_INTAKE: "10-2-appeal-01",
  L2_PENDING_CASE_OWNER_APPEAL_OPINION: "10-2-appeal-04", L2_PENDING_APPEAL_SECRETARIAT_RECEIVE: "10-2-appeal-05",
  L2_PENDING_APPEAL_RULING: "10-2-appeal-06", L2_PENDING_APPEAL_MEMO: "10-2-appeal-07",
  L2_PENDING_BUREAU_DIRECTOR_BOARD_PROPOSE: "10-2-appeal-09", L2_PENDING_APPEAL_DISPATCH: "10-2-appeal-10",
  L2_PENDING_APPEAL_NOTICE_DRAFT: "10-2-appeal-12", L2_PENDING_APPEAL_CASE_OWNER_NOTIFY: "10-2-appeal-13",
};
let passed = 0;
const t = (name, fn) => { fn(); passed += 1; console.log("  ok " + name); };

t("ทุกสถานะเปิดหน้าตามผัง และหน้ามีไฟล์จริง", () => {
  for (const [status, page] of Object.entries(EXPECTED)) {
    assert.ok(String(R.ROUTES[status]).startsWith(page + "-"), `${status} → ${R.ROUTES[status]}`);
    assert.ok(existsSync(ROOT + R.ROUTES[status]), R.ROUTES[status]);
  }
});
t("หน้าที่ตัดไม่เหลือในเส้นทาง และเปิดหน้าแทนโดยคงเลขสำนวน", () => {
  const live = Object.values(R.ROUTES);
  for (const [cut, target] of Object.entries(CUT_PAGES)) {
    assert.ok(!live.includes(cut + ".html"), cut);
    const html = read(cut + ".html");
    assert.ok(html.includes(target + "-") && /location\.search/.test(html), cut);
  }
});
t("สำนวนตัวอย่างและสำนวนค้างไม่อยู่ในสถานะที่ตัด", () => {
  const cutStatus = /L2_PENDING_GROUP_ASSIGN|L2_DEPUTY_SG_RESOLVED|_DENY_MEMO|_CLOSE_MEMO/;
  assert.deepEqual(A.getCases().filter((c) => cutStatus.test(c.statusCode)).map((c) => c.id), []);
});
t("อุทธรณ์เสนอเป็นลำดับ ธุรการผู้บริหาร → รองเลขาธิการ → เลขาธิการ", () => {
  const id = A.getCases().find((c) => c.statusCode === "L2_PENDING_APPEAL_DISPATCH").id;
  A.updateCase(id, { statusCode: "L2_APPEAL_SUBMITTED_TO_BOARD", assignedRole: "case_bureau_admin" });
  const now = () => { const c = A.getCaseById(id); return [c.execRoute.stage, c.assignedRole]; };
  assert.deepEqual(now(), ["RECEIVE", "exec_admin"]);
  E.receive(id, { receiveNo: "2569/9", receiveDate: "2026-12-25", proposerRole: "assist_sg", notes: "" });
  assert.deepEqual(now(), ["PROPOSE", "deputy_sg"], "เลือกผู้อื่นแทนรองเลขาธิการไม่ได้");
  assert.ok(!E.canAct(A.getCaseById(id), "secgen"));
});
t("คำวินิจฉัยของคณะอนุกรรมการและมติคณะกรรมการมีไม่รับไว้พิจารณาตรงกัน", () => {
  const html = read("assets/ecmis-act7-bypass.js");
  const b4 = html.slice(html.indexOf("B4: {"), html.indexOf("B5: {"));
  assert.ok(b4.includes('"NOT_ACCEPT"'));
  assert.ok(read("10-2-appeal-06-subcommittee-ruling.html").includes("NOT_ACCEPT"));
});
t("นับวันทำการข้ามเสาร์อาทิตย์", () => {
  const iso = (v) => (v instanceof Date ? `${v.getFullYear()}-${v.getMonth() + 1}-${v.getDate()}` : String(v));
  assert.match(iso(P.addWorkingDays("2026-12-25", 3)), /2026-12-30/);
  assert.match(iso(P.addWorkingDays("2026-12-21", 10)), /2027-0?1-0?4/);
});
t("แถวเอกสารตัวจริงตรงสัญลักษณ์เอกสารในผังอุทธรณ์", () => {
  const src = read("assets/ecmis-original-doc.js");
  for (const p of ["10-2-appeal-01-legal-admin-intake", "10-2-appeal-01b-district-intake", "10-2-appeal-04-case-owner-opinion", "10-2-38-unit-admin-notify"]) assert.ok(src.includes(`"${p}"`), p);
});
t("หน้าใหม่ไม่มีรหัสหน้าและคำว่ากิจกรรมบนหน้าจอ", () => {
  for (const f of ["10-2-appeal-05-secretariat-receive.html", "10-2-appeal-10-secretariat-dispatch.html"]) {
    const text = read(f).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|<[^>]+>/g, " ");
    assert.doesNotMatch(text, /กิจกรรม|10\.[123]|appeal-\d/, f);
  }
});
console.log(passed + " passed");
