/* ECMIS — แบบเอกสารของคำขอเปิดเผยข้อมูลข่าวสารและอุทธรณ์คำสั่งไม่เปิดเผย (2026-12-25)
   ลงทะเบียนเพิ่มใน ECMISStepDocModels ใช้กับ ecmis-step-doc.js และหน้าผู้บริหาร
   ต้องโหลดหลัง ecmis-10-2.js และ ecmis-step-doc-models.js */
(function (global) {
  "use strict";
  const models = global.ECMISStepDocModels;
  if (!models) return;
  const h = models.helpers;
  const first = h.first;
  const para = h.para;
  const docs = () => global.ECMIS103Docs;
  const flow = () => global.Activity102;
  const BUREAU = "กองบริหารคดี สำนักงาน ป.ป.ท.";
  const SECRETARIAT_POSITION = "ฝ่ายเลขานุการคณะอนุกรรมการวินิจฉัยอุทธรณ์";
  const WAIT_NO = "รอออกเลข";

  function signed(c, slot, name, position) {
    const s = (c.l2Signatures || {})[slot];
    return h.signer(name, position, s && s.image);
  }
  const appellant = (c) => first(c.l2AppellantName, c.requesterName) || h.BLANK;
  const received = (c) => "เลขรับที่ " + (first(c.l2AppealReceiveNo) || h.BLANK) + " ลงวันที่ " + h.longDate(c.l2AppealReceiveDate);
  const appealStory = (c) =>
    "ตามที่ " + appellant(c) + " ยื่นอุทธรณ์คำสั่งไม่เปิดเผยข้อมูลข่าวสาร เรื่อง " + (first(c.title) || h.BLANK) + " " + received(c);

  /* บันทึกความเห็นของฝ่ายเลขานุการฯ ต่อคำขอ */
  function disclosureOpinion(c, f) {
    return {
      title: "บันทึกความเห็นคำขอเปิดเผยข้อมูลข่าวสาร",
      model: docs().memo({
        division: "กองกฎหมาย สำนักงาน ป.ป.ท.",
        docNo: WAIT_NO,
        docDate: h.longDate(""),
        subject: "ความเห็นประกอบการพิจารณาคำขอเปิดเผยข้อมูลข่าวสาร",
        to: "คณะอนุกรรมการพิจารณากลั่นกรองการเปิดเผยข้อมูลข่าวสาร",
        sections: [
          { heading: "1. เรื่องเดิม", html: para((first(c.requesterName) || h.BLANK) + " ขอให้เปิดเผยข้อมูลข่าวสาร เรื่อง " + (first(c.title) || h.BLANK)) },
          { heading: "2. ความเห็นของฝ่ายเลขานุการฯ", html: para(first(f("opinion"), c.l2SecretariatOpinion) || h.BLANK) },
        ],
        closing: "จึงเรียนมาเพื่อโปรดพิจารณา",
        proposer: h.signer(h.person("sub_secretariat"), "ฝ่ายเลขานุการคณะอนุกรรมการพิจารณากลั่นกรองการเปิดเผยข้อมูลข่าวสาร"),
      }),
    };
  }

  /* หนังสือแจ้งรับอุทธรณ์ถึงผู้อุทธรณ์ (ผู้รับผิดชอบสำนวน ภายใน 3 วันทำการ) */
  function appealReceipt(c, f) {
    const org = first(c.l2OriginalCaseOfficerOrg) || "สำนัก/กองผู้รับผิดชอบสำนวน";
    return {
      title: "หนังสือแจ้งรับอุทธรณ์",
      model: docs().letter({
        docNo: first(f("no"), c.l2AppealReceiptNoticeDocNo) || WAIT_NO,
        address: h.ADDRESS,
        docDate: h.longDate(first(f("date"), c.l2AppealReceiptNoticeDate)),
        subject: "แจ้งรับอุทธรณ์คำสั่งไม่เปิดเผยข้อมูลข่าวสาร",
        to: appellant(c),
        ref: "หนังสืออุทธรณ์ของท่าน " + received(c),
        enclosures: [],
        html:
          para("ตามหนังสือที่อ้างถึง ท่านยื่นอุทธรณ์คำสั่งไม่เปิดเผยข้อมูลข่าวสาร เรื่อง " + (first(c.title) || h.BLANK) + " นั้น") +
          para("สำนักงาน ป.ป.ท. ได้รับอุทธรณ์ของท่านไว้แล้ว และจะเสนอคณะอนุกรรมการวินิจฉัยอุทธรณ์และคณะกรรมการ ป.ป.ท. พิจารณาให้แล้วเสร็จภายใน 60 วัน นับแต่วันที่ได้รับคำอุทธรณ์"),
        closing: "จึงเรียนมาเพื่อโปรดทราบ",
        signer: h.signer(first(c.officer).replace(/\s*\(.*$/, ""), "ผู้รับผิดชอบสำนวน"),
        footer: [org, "สำนักงาน ป.ป.ท."],
      }),
    };
  }

  /* ระเบียบวาระเสนอคณะอนุกรรมการวินิจฉัยอุทธรณ์ */
  function appealAgendaMemo(c, f) {
    const check = global.ECMISAppeal ? global.ECMISAppeal.checkText(c) : "-";
    return {
      title: "บันทึกเสนอคณะอนุกรรมการวินิจฉัยอุทธรณ์",
      model: docs().memo({
        division: BUREAU,
        docNo: "-",
        docDate: h.longDate(""),
        subject: "เสนออุทธรณ์คำสั่งไม่เปิดเผยข้อมูลข่าวสารเพื่อพิจารณาวินิจฉัย",
        to: "คณะอนุกรรมการวินิจฉัยอุทธรณ์คำสั่งไม่เปิดเผยข้อมูลหรือข้อเท็จจริง",
        sections: [
          { heading: "1. เรื่องเดิม", html: para(appealStory(c)) },
          { heading: "2. ผลการตรวจอุทธรณ์ของผู้รับผิดชอบสำนวน", html: para(check + "\n" + (first(c.l2AppealCaseOwnerOpinion) || h.BLANK)) },
          { heading: "3. การประชุม", html: para("เสนอเข้าประชุมวันที่ " + h.longDate(first(f("meetingDate"), c.l2AppealMeetingDate)) + " ระเบียบวาระที่ " + (first(f("agendaNo"), c.l2AppealAgendaNo) || h.BLANK)) },
        ],
        closing: "จึงเรียนมาเพื่อโปรดพิจารณา",
        proposer: h.signer(h.person("appeal_subcommittee_secretariat"), SECRETARIAT_POSITION),
      }),
    };
  }

  /* บันทึกเสนอคำวินิจฉัยอุทธรณ์ต่อคณะกรรมการ ป.ป.ท. — ใช้ทั้งขั้นร่าง ลงนาม ออกเลขส่ง และผู้บริหาร */
  function appealBoardMemo(c, f) {
    const ruling = (flow() ? flow().appealRulingText(c) : first(c.l2AppealRulingType)) || h.BLANK;
    return {
      title: "บันทึกเสนอคำวินิจฉัยอุทธรณ์",
      model: docs().memo({
        division: BUREAU,
        docNo: first(f("no"), c.l2AppealBoardDispatchDocNo) || WAIT_NO,
        docDate: h.longDate(first(f("date"), c.l2AppealBoardDispatchDate)),
        subject: "เสนอคำวินิจฉัยอุทธรณ์คำสั่งไม่เปิดเผยข้อมูลข่าวสาร",
        to: "คณะกรรมการ ป.ป.ท. (ผ่านเลขาธิการคณะกรรมการ ป.ป.ท.)",
        sections: [
          { heading: "1. เรื่องเดิม", html: para(first(f("background"), c.l2AppealMemoBackground) || appealStory(c)) },
          { heading: "2. คำวินิจฉัยของคณะอนุกรรมการวินิจฉัยอุทธรณ์", html: para(ruling + "\n" + first(f("considerations"), c.l2AppealMemoConsiderations, c.l2AppealRulingReason)) },
          { heading: "3. ข้อเสนอ", html: para(first(f("proposal"), c.l2AppealMemoProposal) || "เห็นควรเสนอคณะกรรมการ ป.ป.ท. พิจารณามีมติต่อคำอุทธรณ์") },
        ],
        closing: "จึงเรียนมาเพื่อโปรดพิจารณา",
        proposer: signed(c, "appealSecretariatMemo", h.person("appeal_subcommittee_secretariat"), SECRETARIAT_POSITION),
        opinions: [
          Object.assign(signed(c, "appealBureauDirectorBoardPropose", h.person("case_bureau_director"), "ผู้อำนวยการกองบริหารคดี"),
            { no: "4", title: "ความเห็นผู้อำนวยการกองบริหารคดี", text: first(f("director"), c.l2AppealBoardProposeNotes) }),
        ],
      }),
    };
  }

  /* หนังสือแจ้งผลการพิจารณาอุทธรณ์ถึงผู้อุทธรณ์ */
  function appealResultLetter(c, f) {
    const result = first(c.l2AppealBoardResolutionTypeName) || h.BLANK;
    return {
      title: "หนังสือแจ้งผลการพิจารณาอุทธรณ์",
      model: docs().letter({
        docNo: first(f("no"), c.l2AppealNotifyExternalDocNo) || WAIT_NO,
        address: h.ADDRESS,
        docDate: h.longDate(first(f("date"), c.l2AppealNotifyDate)),
        subject: "แจ้งผลการพิจารณาอุทธรณ์คำสั่งไม่เปิดเผยข้อมูลข่าวสาร",
        to: appellant(c),
        ref: "หนังสืออุทธรณ์ของท่าน " + received(c),
        enclosures: ["สำเนาคำวินิจฉัย จำนวน 1 ชุด"],
        html:
          para("ตามหนังสือที่อ้างถึง ท่านยื่นอุทธรณ์คำสั่งไม่เปิดเผยข้อมูลข่าวสาร เรื่อง " + (first(c.title) || h.BLANK) + " นั้น") +
          para("คณะกรรมการ ป.ป.ท. พิจารณาแล้วมีมติ " + result + " มติดังกล่าวเป็นที่สุด") +
          para(first(f("body"), c.l2AppealNoticeBody, c.l2AppealRulingReason) || h.BLANK),
        closing: "จึงเรียนมาเพื่อโปรดทราบ",
        signer: h.signer(first(c.l2AppealCaseOwner).replace(/\s*\(.*$/, ""), "ผู้รับผิดชอบสำนวน"),
        footer: [first(c.l2OriginalCaseOfficerOrg) || "สำนัก/กองผู้รับผิดชอบสำนวน", "สำนักงาน ป.ป.ท."],
      }),
    };
  }

  models.register("disclosureOpinion", disclosureOpinion);
  models.register("appealReceipt", appealReceipt);
  models.register("appealAgendaMemo", appealAgendaMemo);
  models.register("appealBoardMemo", appealBoardMemo);
  models.register("appealResultLetter", appealResultLetter);
})(typeof window !== "undefined" ? window : globalThis);
