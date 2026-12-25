/* ECMIS — ช่องความเห็นของหน้าตรวจ/ลงนาม เมื่อเลือกส่งกลับ (หน้า 07 08 14 15) (2026-12-25)
   ข้อความตั้งต้นเป็นถ้อยคำเห็นชอบ ถ้าส่งกลับโดยไม่ล้างออก นิติกรจะได้ "เห็นชอบ…" เป็นเหตุผล
   ECMISReturnNote.toggle(idช่อง, ส่งกลับ?) · ECMISReturnNote.isMissing(idช่อง) = ส่งกลับแต่ไม่ระบุเหตุผล */
(function (global) {
  "use strict";
  if (global.ECMISReturnNote) return;

  const kept = {};

  function toggle(fieldId, isReturn) {
    const field = document.getElementById(fieldId);
    if (!field || !!kept[fieldId] === isReturn) return;
    if (isReturn) {
      kept[fieldId] = { value: field.value, placeholder: field.placeholder };
      field.value = "";
      field.placeholder = "ระบุเหตุผลที่ส่งกลับและส่วนที่ให้แก้ไข";
      return;
    }
    field.value = kept[fieldId].value;
    field.placeholder = kept[fieldId].placeholder;
    delete kept[fieldId];
  }

  function isMissing(fieldId) {
    const field = document.getElementById(fieldId);
    if (field.value.trim()) return false;
    Swal.fire({ icon: "warning", title: "กรุณาระบุเหตุผลที่ส่งกลับ", confirmButtonColor: "#1e3a8a" }).then(function () {
      field.focus();
    });
    return true;
  }

  global.ECMISReturnNote = { toggle: toggle, isMissing: isMissing };
})(window);
