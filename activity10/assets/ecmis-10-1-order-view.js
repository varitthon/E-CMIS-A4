/* ECMIS — แสดงคำสั่งไต่สวนเพิ่มเติมในหน้ามอบหมาย (หน้า 20 และ 21) (2026-12-25)
   หน้าสองหน้านี้เดิมเขียนข้อความสำหรับคำวินิจฉัยชี้ขาดเท่านั้น
   ECMISOrderView.apply(case, ตัวเลือก) เรียกหลังหน้าเติมข้อมูลเสร็จ
     noteId = ช่องข้อสั่งการของหน้า · inquiryNote = ข้อสั่งการตั้งต้นเมื่อเป็นคำสั่งไต่สวนเพิ่มเติม */
(function (global) {
  "use strict";
  if (global.ECMISOrderView) return;

  const ORDER_LABEL = "คำสั่งไต่สวนเพิ่มเติม";

  function isInquiry(c) {
    return !!c && c.oagOrderType === "ADDITIONAL_INQUIRY";
  }

  function setText(selector, text) {
    const el = document.querySelector(selector);
    if (el) el.textContent = text;
  }

  function labelOf(fieldId, text) {
    const field = document.getElementById(fieldId);
    const label = field && field.closest(".form-group").querySelector("label");
    if (label) label.textContent = text;
  }

  function apply(c, options) {
    if (!isInquiry(c)) return;
    setText(".verdict-final-title span", "คำสั่งของอัยการ");
    setText("#f_verdictHeadline", ORDER_LABEL);
    document.getElementById("f_verdictHeadline").className = "verdict-final-headline unknown";
    const compare = document.getElementById("verdictCompareLine");
    if (compare) compare.style.display = "none";
    labelOf("f_oagVerdictNo", "เลขที่หนังสือของอัยการ");
    labelOf("f_oagVerdictDate", "วันที่ในหนังสือของอัยการ");
    labelOf("f_oagVerdictSummary", "รายละเอียดที่อัยการให้ไต่สวนเพิ่มเติม");
    labelOf("f_oagVerdictFile", "ไฟล์หนังสือคำสั่งไต่สวนเพิ่มเติม");
    const note = options && document.getElementById(options.noteId);
    if (note) note.value = options.inquiryNote;
  }

  global.ECMISOrderView = { isInquiry: isInquiry, apply: apply };
})(window);
