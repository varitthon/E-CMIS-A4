/* หน่วยทดสอบ — เส้นแบ่งฟอร์ม | เอกสาร (assets/ecmis-split.js)
   Run: node activity10/tests/split-ratio.test.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";

const sandbox = {};
new Function("window", fs.readFileSync(new URL("../assets/ecmis-split.js", import.meta.url), "utf8"))(sandbox);
const S = sandbox.ECMISSplit;

let passed = 0;
const t = (name, fn) => {
  fn();
  passed++;
  console.log("  ✓ " + name);
};

t("ค่าที่จำไว้ผิดรูปแบบถูกทิ้ง", () => {
  [null, "", "abc", "0", "1", "-1", "2"].forEach((v) => assert.equal(S.parseRatio(v), null, String(v)));
  assert.equal(S.parseRatio("0.4"), 0.4);
});
t("สองฝั่งไม่แคบกว่า 380px", () => {
  assert.equal(S.ratioFromPx(10, 1000), 0.38);
  assert.equal(S.ratioFromPx(9999, 1000), (1000 - 22 - 380) / 1000);
  assert.equal(S.ratioFromPx(500, 1000), 0.5);
});
t("กล่องแคบเกินไป ไม่ปรับ", () => assert.equal(S.ratioFromPx(300, 700), null));
t("ค่า CSS เป็นเปอร์เซ็นต์ ปรับตามจอที่กว้างต่างกันได้", () => {
  assert.equal(S.columnCss(0.45), "clamp(380px, 45%, calc(100% - 402px))");
});

console.log(`\n${passed} tests passed`);
