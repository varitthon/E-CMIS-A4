/* ECMIS — เอกสารที่กำลังออกเลขในหน้า 16 (2026-12-25): บันทึกเสนอหนังสือความเห็นให้ผู้บริหารลงนาม
   แสดงคู่กับฟอร์ม เลขที่ วันที่ และหมายเหตุขึ้นในเอกสารทันทีที่กรอก (แบบเดียวกับหน้า 09)
   ใช้: ECMISFinalDispatchDoc.mount("finalDispatchDocPreview", caseObj) หลังหน้าเติมข้อมูลสำนวนแล้ว */
(function (global) {
  "use strict";

  const DOC_NAME = "บันทึกเสนอหนังสือความเห็น";
  const SIGNED_TEXT = "ลงนามแล้ว";
  const FIELDS = ["in_finalDispatchNo", "in_finalDispatchDate", "in_finalDispatchNotes"];
  const DEFAULT_OWNER = "นายณัฐพล บัวทุม (นิติกรชำนาญการพิเศษ)";

  function textOf(id) {
    const el = document.getElementById(id);
    return el ? el.textContent.replace(/\s+/g, " ").trim() : "";
  }

  function valueOf(id, fallback) {
    const el = document.getElementById(id);
    return (el ? el.value.trim() : "") || fallback || "";
  }

  function personOf(roleId) {
    const role = ((global.ECMIS && global.ECMIS.ROLES) || []).find(function (r) { return r.id === roleId; });
    return role ? role.name : "";
  }

  function signed(image) {
    return image ? { image: image } : null;
  }

  function para(text) {
    return "<p>" + global.ECMIS103Docs.esc(text) + "</p>";
  }

  function opinion(no, title, noteId, image, roleId) {
    return {
      no: no,
      title: "ความเห็น" + title,
      text: textOf(noteId),
      sig: signed(image),
      waitText: SIGNED_TEXT,
      name: personOf(roleId),
      position: title,
    };
  }

  function model(c) {
    const D = global.ECMIS103Docs;
    const owner = /^(.*?)\s*(?:\((.*)\))?$/.exec(global.Activity10.caseOwnerOf(c) || DEFAULT_OWNER) || [];
    return D.memo({
      division: "กองกฎหมาย สำนักงาน ป.ป.ท.",
      docNo: valueOf(FIELDS[0], c.finalDispatchRound2No),
      docDate: D.thaiLongDate(valueOf(FIELDS[1], c.finalDispatchRound2Date)),
      subject: textOf("f_finalDocSubject") || "-",
      to: "เลขาธิการคณะกรรมการ ป.ป.ท. (ผ่านรองเลขาธิการคณะกรรมการ ป.ป.ท.)",
      sections: [
        { heading: "1. เรื่องเดิม", html: para(textOf("f_source") + " มีหนังสือที่ " + textOf("f_docNo") + " แจ้งความเห็นของพนักงานอัยการ") },
        { heading: "2. ข้อพิจารณา", html: para(textOf("f_finalOpinionType")) + para(textOf("f_finalDocSummary")) },
      ],
      closing: valueOf(FIELDS[2], c.finalDispatchRound2Notes) || "จึงเรียนมาเพื่อโปรดพิจารณาลงนาม",
      proposer: { sig: signed(c.officerFinalDocSignature), name: owner[1] || "", position: owner[2] || "นิติกร", waitText: SIGNED_TEXT },
      opinions: [
        opinion("3", "ผู้อำนวยการกลุ่มงานความเห็นแย้ง", "f_groupDirectorNotes", c.groupDirectorFinalReviewSignature, "group_director"),
        opinion("4", "ผู้อำนวยการกองกฎหมาย", "f_legalDirectorNotes", c.legalDirectorFinalReviewSignature, "dir_legal"),
      ],
    });
  }

  function mount(hostId, caseObj) {
    const viewer = global.ECMIS103Docs.createViewer(hostId, { title: DOC_NAME, fileName: DOC_NAME + " " + caseObj.id });
    if (!viewer) return;
    const render = function () { viewer.render(model(caseObj)); };
    FIELDS.forEach(function (id) {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", render);
      el.addEventListener("change", render);
    });
    if (global.ECMISDocFile) global.ECMISDocFile.setDefaults(FIELDS[0], { name: DOC_NAME + " " + caseObj.id });
    render();
  }

  global.ECMISFinalDispatchDoc = { mount: mount };
})(window);
