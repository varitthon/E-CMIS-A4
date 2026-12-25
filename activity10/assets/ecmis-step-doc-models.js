/* ECMIS — แบบเอกสารของขั้นตอนที่เดิมมีแต่ช่องกรอกหรือช่องแนบไฟล์ (2026-12-25)
   ECMISStepDocModels.build(kind, caseObj, field) → { title, model }
     field(key) = ข้อความที่ผู้ใช้กรอกในหน้า (ว่าง = ใช้ข้อมูลสำนวน แล้วจึงใช้ข้อความตั้งต้น)
   เนื้อความตั้งต้นเป็นตัวอย่าง ใช้แสดงรูปแบบเอกสารเท่านั้น ไม่บันทึกลงสำนวน
   ต้องโหลดหลัง ecmis-10-3-docs.js */
(function (global) {
  "use strict";

  const BLANK = "……";
  const DIVISION = "กองกฎหมาย สำนักงาน ป.ป.ท.";
  const BOARD = "คณะกรรมการป้องกันและปราบปรามการทุจริตในภาครัฐ";
  const ADDRESS = "สำนักงาน ป.ป.ท.\nอาคารซอฟต์แวร์ปาร์ค ถนนแจ้งวัฒนะ\nอำเภอปากเกร็ด จังหวัดนนทบุรี 11120";
  const FOOTER = ["กองกฎหมาย สำนักงาน ป.ป.ท.", "โทร. 0 2502 6585"];
  const COURT_OFFICE = "อธิบดีอัยการ สำนักงานคดีปกครอง";
  const DEFAULT_OPINION =
    "พิจารณาแล้วเห็นว่าพยานหลักฐานและเส้นทางการเงินมีความเชื่อมโยงชัดเจน จึงเห็นควรทำความเห็นแย้งเสนอคณะกรรมการ ป.ป.ท. เพื่อพิจารณามีมติ";

  function docs() { return global.ECMIS103Docs; }

  function first() {
    for (let i = 0; i < arguments.length; i++) {
      const text = String(arguments[i] == null ? "" : arguments[i]).trim();
      if (text && text !== "-") return text;
    }
    return "";
  }

  function para(text) {
    return first(text).split(/\n+/).map(function (line) { return "<p>" + docs().esc(line || BLANK) + "</p>"; }).join("");
  }

  function person(roleId) {
    const role = ((global.ECMIS && global.ECMIS.ROLES) || []).find(function (r) { return r.id === roleId; });
    return role ? role.name : "";
  }

  /* "ชื่อ (ตำแหน่ง)" → { name, position } */
  function splitName(text, fallbackPosition) {
    const m = /^(.*?)\s*(?:\((.*)\))?$/.exec(first(text)) || [];
    return { name: m[1] || "", position: m[2] || fallbackPosition };
  }

  function isoToday() {
    return new Date().toLocaleDateString("sv-SE");
  }

  /* รับ ISO หรือ วว-ดด-ปปปป (พ.ศ.) — ข้อความอื่นแสดงตามเดิม */
  function longDate(value) {
    const text = first(value);
    if (!text) return docs().thaiLongDate(isoToday());
    const th = /^(\d{2})-(\d{2})-(\d{4})$/.exec(text);
    const iso = th ? th[3] - 543 + "-" + th[2] + "-" + th[1] : text;
    return docs().thaiLongDate(iso) || text;
  }

  function signer(name, position, image) {
    return { sig: image ? { image: image } : null, name: name, position: position, waitText: "รอลงนาม" };
  }

  function owner(c) {
    const A = global.Activity10;
    const who = splitName((A && A.caseOwnerOf && A.caseOwnerOf(c)) || "นายณัฐพล บัวทุม (นิติกรชำนาญการพิเศษ)", "นิติกร");
    return signer(who.name, who.position);
  }

  function courtLawyer() {
    return signer(person("case_legal_officer"), "นิติกร กลุ่มงานคดี");
  }

  /* ------------------------------------------------------------------ ความเห็นพนักงานอัยการ */
  function opinionMemo(c, f) {
    const caseType = first(c.prosecutorCaseTypeName).replace(/^\d+\.\s*/, "") || BLANK;
    return {
      title: "บันทึกเสนอความเห็น",
      model: docs().memo({
        division: DIVISION,
        docNo: first(f("no"), c.adminDispatchNo) || "รอออกเลข",
        docDate: longDate(first(f("date"), c.adminDispatchDate)),
        subject: first(c.title) || BLANK,
        to: "คณะกรรมการ ป.ป.ท. (ผ่านเลขาธิการคณะกรรมการ ป.ป.ท.)",
        sections: [
          { heading: "1. เรื่องเดิม", html: para((first(c.source) || "สำนักงานอัยการ") + " มีหนังสือที่ " + (first(c.docNo) || BLANK) + " แจ้งความเห็นของพนักงานอัยการ (" + caseType + ")") },
          { heading: "2. ความเห็นของนิติกร", html: para(first(f("opinion"), c.legalOpinionDraft, c.legalOpinion, c.summary, DEFAULT_OPINION)) },
        ],
        closing: "จึงเรียนมาเพื่อโปรดพิจารณา",
        proposer: Object.assign(owner(c), c.officerOpinionSignature ? { sig: { image: c.officerOpinionSignature } } : {}),
        opinions: [
          Object.assign(signer(person("group_director"), "ผู้อำนวยการกลุ่มงานความเห็นแย้ง", c.groupDirectorApprovalSignature),
            { no: "3", title: "ความเห็นผู้อำนวยการกลุ่มงานความเห็นแย้ง", text: first(f("group"), c.groupDirectorReviewNotes, c.groupDirectorEndorsement) }),
          Object.assign(signer(person("dir_legal"), "ผู้อำนวยการกองกฎหมาย", c.legalDirectorApprovalSignature),
            { no: "4", title: "ความเห็นผู้อำนวยการกองกฎหมาย", text: first(f("director"), c.legalDirectorApprovalNotes) }),
        ],
      }),
    };
  }

  function finalLetter(c, f) {
    const A = global.Activity10;
    const opinion = first(f("type"), c.finalOpinionType);
    const agreed = opinion === "AGREE" || !!(A && A.isAgreedOpinion && opinion && A.isAgreedOpinion(opinion));
    return {
      title: agreed ? "หนังสือความเห็นชอบ" : "หนังสือความเห็นแย้ง",
      model: docs().letter({
        docNo: first(f("no"), c.externalDispatchNo, c.finalDispatchRound2No).replace(/^ที่\s*/, "") || "รอออกเลข",
        address: ADDRESS,
        docDate: longDate(first(f("date"), c.externalDispatchDate, c.finalDispatchRound2Date)),
        subject: first(f("subject"), c.finalDocSubject, c.title) || BLANK,
        to: agreed ? first(c.source) || "อธิบดีอัยการ" : "อัยการสูงสุด",
        ref: "หนังสือ" + (first(c.source) || "สำนักงานอัยการ") + " ที่ " + (first(c.docNo) || BLANK),
        enclosures: ["สำเนาความเห็นของพนักงานอัยการ จำนวน 1 ชุด", "เอกสารประกอบสำนวน จำนวน 1 ชุด"],
        html:
          para("ตามหนังสือที่อ้างถึง พนักงานอัยการได้แจ้งความเห็นในสำนวนคดีที่ " + (first(c.lawReceiveNo, c.id) || BLANK) + " เพื่อให้คณะกรรมการ ป.ป.ท. พิจารณา นั้น") +
          para(first(f("summary"), c.finalDocSummary, c.legalOpinionDraft, DEFAULT_OPINION)),
        closing: agreed ? "จึงเรียนมาเพื่อโปรดทราบ" : "จึงเรียนมาเพื่อโปรดพิจารณาชี้ขาด",
        signer: signer(person("chairman"), "ประธานกรรมการ ป.ป.ท."),
        footer: FOOTER,
      }),
    };
  }

  function verdictNotice(c, f) {
    return {
      title: "หนังสือแจ้งผลคำวินิจฉัยชี้ขาดของอัยการสูงสุด",
      model: docs().memo({
        division: DIVISION,
        docNo: first(f("no"), c.caseClosedNotifyDocNo) || "รอออกเลข",
        docDate: longDate(first(f("date"), c.caseClosedNotifyDate)),
        subject: first(f("subject")) || "แจ้งผลคำวินิจฉัยชี้ขาดของอัยการสูงสุด",
        to: [first(f("to")) || "ผู้อำนวยการกองบริหารคดี", first(f("toOwner"))].filter(Boolean).join(" และ"),
        sections: [
          { heading: "1. เรื่องเดิม", html: para("สำนวนคดีที่ " + (first(c.lawReceiveNo, c.id) || BLANK) + " เรื่อง " + (first(c.title) || BLANK)) },
          { heading: "2. ผลคำวินิจฉัยชี้ขาด", html: para(first(f("result"), c.oagVerdictSummary, c.oagVerdictDecision) || BLANK) },
        ],
        closing: first(f("notes")) || "จึงเรียนมาเพื่อโปรดทราบและดำเนินการต่อไป",
        proposer: owner(c),
      }),
    };
  }

  /* หนังสือถึงกอง/สำนักที่ต้องไต่สวนเพิ่มเติม (หน้า 23–26) */
  function inquiryLetter(c, f) {
    const q = c.inquiry || {};
    const director = q.director || {};
    return {
      title: "หนังสือขอให้ไต่สวนเพิ่มเติม",
      model: docs().memo({
        division: DIVISION,
        docNo: first(f("no"), q.dispatchNo) || "รอออกเลข",
        docDate: longDate(first(f("date"), q.dispatchDate)),
        subject: first(f("subject"), q.subject) || "ขอให้ไต่สวนเพิ่มเติมตามคำสั่งอัยการสูงสุด",
        to: "ผู้อำนวยการ" + (first(f("unit"), q.unit) || BLANK),
        sections: [
          { heading: "1. เรื่องเดิม", html: para("ตามหนังสือสำนักงานอัยการสูงสุด ที่ " + (first(c.oagVerdictNo) || BLANK) + " มีคำสั่งให้ไต่สวนเพิ่มเติมในสำนวนคดีที่ " + (first(c.lawReceiveNo, c.id) || BLANK) + " เรื่อง " + (first(c.title) || BLANK)) },
          { heading: "2. ประเด็นที่ต้องไต่สวนเพิ่มเติม", html: para(first(f("issues"), q.issues, c.oagVerdictSummary)) },
          { heading: "3. กำหนดเวลา", html: para("ขอให้ไต่สวนให้แล้วเสร็จและส่งเอกสารให้อัยการสูงสุด ภายในวันที่ " + longDate(first(f("due"), q.dueDate))) },
        ],
        closing: "จึงเรียนมาเพื่อโปรดดำเนินการ",
        proposer: signer(person("dir_legal"), "ผู้อำนวยการกองกฎหมาย", director.signature),
      }),
    };
  }

  /* หนังสือนำส่งเอกสารไต่สวนเพิ่มเติมถึงอัยการสูงสุด (หน้า 27) */
  function inquiryResultLetter(c, f) {
    const q = c.inquiry || {};
    return {
      title: "หนังสือส่งเอกสารไต่สวนเพิ่มเติม",
      model: docs().letter({
        docNo: first(f("no")) || "รอออกเลข",
        address: ADDRESS,
        docDate: longDate(f("date")),
        subject: "ส่งเอกสารไต่สวนเพิ่มเติม",
        to: "อัยการสูงสุด",
        ref: "หนังสือสำนักงานอัยการสูงสุด ที่ " + (first(c.oagVerdictNo) || BLANK),
        enclosures: ["เอกสารไต่สวนเพิ่มเติม จำนวน 1 ชุด"],
        html:
          para("ตามหนังสือที่อ้างถึง อัยการสูงสุดมีคำสั่งให้ไต่สวนเพิ่มเติมในสำนวนคดีที่ " + (first(c.lawReceiveNo, c.id) || BLANK) + " นั้น") +
          para((first(q.unit) || "กอง/สำนักผู้รับผิดชอบสำนวน") + " ได้ไต่สวนเพิ่มเติมเสร็จแล้ว สรุปผลดังนี้") +
          para(first(f("summary")) || BLANK),
        closing: "จึงเรียนมาเพื่อโปรดพิจารณา",
        signer: signer("", "ผู้อำนวยการ" + (first(q.unit) || "กอง/สำนักผู้รับผิดชอบสำนวน")),
        footer: [first(q.unit) || "กอง/สำนักผู้รับผิดชอบสำนวน"],
      }),
    };
  }

  /* ------------------------------------------------------------------ คำขอเปิดเผยข้อมูลข่าวสาร */
  function requesterNotice(c, f) {
    const flow = global.Activity102;
    const unit = first(flow ? flow.noticeUnitOf(c) : c.sourceUnit) || "สำนัก/กองผู้รับผิดชอบสำนวน";
    const result = flow ? flow.finalResolutionOf(c) : { type: c.l2ResolutionType, name: c.l2ResolutionTypeName };
    const isReply = !!flow && flow.isConsultReply(c);
    const denied = !isReply && (result.type === "DENY" || result.type === "PARTIAL");
    const outcome = isReply
      ? "สำนักงาน ป.ป.ท. พิจารณาแล้วขอเรียนตอบข้อหารือว่า " + (first(c.l2SecretariatOpinion) || BLANK)
      : "สำนักงาน ป.ป.ท. พิจารณาแล้วมีผลการพิจารณา " + (first(result.name) || BLANK) + " " + first(result.byBoard ? c.l2BoardResolutionRound2Text : c.l2ResolutionDetail);
    return {
      title: "หนังสือแจ้งผลการพิจารณาคำขอเปิดเผยข้อมูลข่าวสาร",
      model: docs().letter({
        docNo: first(f("no")) || "รอออกเลข",
        address: ADDRESS,
        docDate: longDate(f("date")),
        subject: "แจ้งผลการพิจารณาคำขอเปิดเผยข้อมูลข่าวสาร",
        to: first(c.requesterName) || BLANK,
        ref: "คำขอเปิดเผยข้อมูลข่าวสาร เลขที่ " + c.id,
        enclosures: ["สำเนามติที่เกี่ยวข้อง จำนวน 1 ชุด"],
        html:
          para("ตามคำขอที่อ้างถึง ท่านขอให้เปิดเผยข้อมูลข่าวสาร เรื่อง " + (first(c.title) || BLANK) + " นั้น") +
          para(outcome) +
          (denied ? para("หากท่านไม่เห็นด้วยกับผลการพิจารณา ท่านมีสิทธิยื่นอุทธรณ์ภายใน 30 วัน นับแต่วันที่ได้รับแจ้ง") : ""),
        closing: "จึงเรียนมาเพื่อโปรดทราบ",
        signer: signer("", "ผู้อำนวยการ" + unit.replace(/^ผู้อำนวยการ/, "")),
        footer: [unit, "สำนักงาน ป.ป.ท."],
      }),
    };
  }

  /* ------------------------------------------------------------------ คดีปกครอง — คำคู่ความ */
  function respondentNo(c) {
    const at = (c.defendants || []).findIndex(function (n) { return /ป\.ป\.ท|ป้องกันและปราบปรามการทุจริตในภาครัฐ/.test(n); });
    return String(at >= 0 ? at + 1 : 1);
  }

  function partyLine(list) {
    const names = (list || []).filter(Boolean);
    return names.length > 1 ? names[0] + " กับพวกรวม " + names.length + " คน" : names[0] || BLANK;
  }

  function courtHead(c, p) {
    const D = docs();
    const t = function (v) { return D.th(D.esc(v)); };
    const line = function (key, value) {
      return '<div class="l3p-line"><span class="l3p-key">' + key + '</span><span class="l3p-dot">' + (t(value) || "&nbsp;") + "</span></div>";
    };
    const party = function (list, role) {
      return '<div class="l3p-line"><span class="l3p-dot">' + t(partyLine(list)) + '</span><span class="l3p-key">' + role + "</span></div>";
    };
    return [
      '<div class="l3p-answer-top"><div class="l3p-left"><div style="padding-left:0.8cm">' + p.paper + 'ของ</div><div style="padding-left:0.8cm">ผู้ถูกฟ้องคดีที่ ' +
        t(respondentNo(c)) + '</div></div><div><img class="l3p-garuda is-lg" src="garuda.png" alt="ตราครุฑ" /></div>' +
        '<div class="l3p-right"><div>(ร่าง)</div><div style="height:0.7cm"></div>' +
        line("คดีหมายเลขดำที่", first(c.blackCaseNo)) + line("คดีหมายเลขแดงที่", first(c.redCaseNo)) + "</div></div>" +
        '<div class="l3p-court">' + t(p.court) + '</div><div class="l3p-center">วันที่ ' + t(longDate(p.date)) + "</div>",
      '<div class="l3p-between"><span class="l3p-key">ระหว่าง</span><span class="l3p-brace"></span><div class="l3p-party">' +
        party(c.plaintiffs, "ผู้ฟ้องคดี") + party(c.defendants, "ผู้ถูกฟ้องคดี") + "</div></div>",
    ];
  }

  /* p = { paper, court, date, intro, body, request, sign } */
  function courtPaper(c, p) {
    const D = docs();
    const paragraphs = function (text) {
      return first(text).split(/\n+/).map(function (line) {
        const shown = D.th(line || BLANK);
        return { html: '<p class="l3p-para">' + D.esc(shown) + "</p>", split: { cls: "l3p-para", text: shown } };
      });
    };
    const blocks = courtHead(c, p)
      .concat(['<div class="l3p-gap"></div>'], paragraphs(p.intro), paragraphs(p.body), paragraphs(p.request))
      .concat([
        '<div class="l3p-center" style="margin-top:8px">ควรมิควรแล้วแต่จะโปรด</div>',
        '<div class="l3p-sign" style="margin-left:30%"><div>ลงชื่อ ................................ ' + p.sign + '</div><div class="l3p-sign-wait">รอลงนาม</div><div>(' +
          D.esc(person("chairman")) + ")</div><div>ประธานกรรมการ ป.ป.ท.</div></div>",
      ]);
    return {
      blocks: blocks,
      decor: function (i) { return i > 0 ? '<div class="l3p-pageno">- ' + D.th(i + 1) + " -</div>" : ""; },
    };
  }

  function stayAppeal(c, f) {
    const court = first(c.courtName) || "ศาลปกครอง" + BLANK;
    return {
      title: "คำอุทธรณ์คำสั่งทุเลาการบังคับ",
      model: courtPaper(c, {
        paper: "คำอุทธรณ์",
        court: "ศาลปกครองสูงสุด",
        date: first(f("date"), c.l3StayAppealSentDate),
        intro: "ข้าพเจ้า " + BOARD + " ขอยื่นอุทธรณ์คำสั่งของ" + court + " ที่ให้ทุเลาการบังคับตามคำสั่งทางปกครอง ดังนี้",
        body: first(f("body"), c.l3StayAppealDraftNotes) || "คำสั่งทางปกครองที่พิพาทออกโดยชอบด้วยกฎหมาย และการทุเลาการบังคับจะเป็นอุปสรรคต่อการบริหารงานของรัฐ",
        request: "จึงขอศาลปกครองสูงสุดได้โปรดมีคำสั่งกลับคำสั่งของ" + court + " เป็นให้ยกคำขอทุเลาการบังคับ",
        sign: "ผู้อุทธรณ์",
      }),
    };
  }

  function verdictAppeal(c, f) {
    const court = first(c.courtName) || "ศาลปกครอง" + BLANK;
    return {
      title: "คำอุทธรณ์คำพิพากษา",
      model: courtPaper(c, {
        paper: "คำอุทธรณ์",
        court: "ศาลปกครองสูงสุด",
        date: f("date"),
        intro: "ข้าพเจ้า " + BOARD + " ขอยื่นอุทธรณ์คำพิพากษาของ" + court + " คดีหมายเลขแดงที่ " + (first(c.redCaseNo) || BLANK) + " ดังนี้",
        body: first(f("body"), c.l9aDraftText, c.l8VerdictIssues, c.l3VerdictIssues) || "ผู้อุทธรณ์ไม่เห็นพ้องด้วยกับคำพิพากษาของศาลปกครองชั้นต้น เนื่องจากมติของคณะกรรมการ ป.ป.ท. ชอบด้วยกฎหมาย",
        request: "จึงขอศาลปกครองสูงสุดได้โปรดพิพากษากลับคำพิพากษาของ" + court + " เป็นให้ยกฟ้อง",
        sign: "ผู้อุทธรณ์",
      }),
    };
  }

  function appealReply(c, f) {
    return {
      title: "คำแก้อุทธรณ์",
      model: courtPaper(c, {
        paper: "คำแก้อุทธรณ์",
        court: "ศาลปกครองสูงสุด",
        date: f("date"),
        intro: "ข้าพเจ้า " + BOARD + " ขอยื่นคำแก้อุทธรณ์ในคดีหมายเลขแดงที่ " + (first(c.redCaseNo) || BLANK) + " ดังนี้",
        body: first(f("body"), c.l7DraftText) || "คำพิพากษาของศาลปกครองชั้นต้นชอบด้วยข้อเท็จจริงและข้อกฎหมายแล้ว อุทธรณ์ของผู้ฟ้องคดีฟังไม่ขึ้น",
        request: "จึงขอศาลปกครองสูงสุดได้โปรดพิพากษายืนตามคำพิพากษาของศาลปกครองชั้นต้น",
        sign: "ผู้แก้อุทธรณ์",
      }),
    };
  }

  /* ------------------------------------------------------------------ คดีปกครอง — หนังสือและบันทึก */
  function courtLetter(c, f, p) {
    const black = first(c.blackCaseNo) || BLANK;
    return {
      title: p.title,
      model: docs().letter({
        docNo: first(f("no"), p.no) || "รอออกเลข",
        address: ADDRESS,
        docDate: longDate(first(f("date"), p.date)),
        subject: p.subject + " คดีหมายเลขดำที่ " + black,
        to: COURT_OFFICE,
        ref: "",
        enclosures: p.enclosures,
        html: para("ตามที่สำนักงานคดีปกครองเป็นผู้แก้ต่างคดีหมายเลขดำที่ " + black + " ระหว่าง " + partyLine(c.plaintiffs) + " ผู้ฟ้องคดี กับ " + partyLine(c.defendants) + " ผู้ถูกฟ้องคดี นั้น") +
          para(p.body),
        closing: "จึงเรียนมาเพื่อโปรดพิจารณาดำเนินการต่อไป",
        signer: signer(person("dir_legal"), "ผู้อำนวยการกองกฎหมาย ปฏิบัติราชการแทน\nเลขาธิการคณะกรรมการ ป.ป.ท."),
        footer: FOOTER,
      }),
    };
  }

  function replyLetter(c, f) {
    return courtLetter(c, f, {
      title: "หนังสือนำส่งคำแก้อุทธรณ์",
      no: c.l7ExternalDocNo, date: c.l7ExternalDocDate,
      subject: "ขอส่งคำแก้อุทธรณ์",
      enclosures: ["คำแก้อุทธรณ์ จำนวน 1 ชุด", "เอกสารประกอบ จำนวน 1 ชุด"],
      body: "สำนักงาน ป.ป.ท. ได้จัดทำคำแก้อุทธรณ์พร้อมเอกสารประกอบเสร็จเรียบร้อยแล้ว จึงขอส่งมาเพื่อดำเนินการยื่นต่อศาลปกครองสูงสุด",
    });
  }

  function appealLetter(c, f) {
    return courtLetter(c, f, {
      title: "หนังสือนำส่งคำอุทธรณ์",
      no: first(c.l10ExternalDocNo, c.l9aExternalDocNo), date: first(c.l10ExternalDocDate, c.l9aExternalDocDate),
      subject: "ขอส่งคำอุทธรณ์คำพิพากษา",
      enclosures: ["คำอุทธรณ์ จำนวน 1 ชุด", "สำเนาคำพิพากษา จำนวน 1 ชุด"],
      body: "สำนักงาน ป.ป.ท. ได้จัดทำคำอุทธรณ์คำพิพากษาพร้อมเอกสารประกอบเสร็จเรียบร้อยแล้ว จึงขอส่งมาเพื่อดำเนินการยื่นต่อศาลปกครองสูงสุด",
    });
  }

  function noAppealLetter(c, f) {
    return courtLetter(c, f, {
      title: "หนังสือแจ้งความประสงค์ไม่อุทธรณ์",
      no: c.l9bExternalDocNo, date: c.l9bExternalDocDate,
      subject: "แจ้งความประสงค์ไม่อุทธรณ์คำพิพากษา",
      enclosures: ["สำเนามติคณะกรรมการ ป.ป.ท. จำนวน 1 ชุด"],
      body: first(f("body"), c.l9bDraftText) || "คณะกรรมการ ป.ป.ท. มีมติไม่อุทธรณ์คำพิพากษา จึงขอแจ้งความประสงค์ไม่อุทธรณ์คดีดังกล่าว",
    });
  }

  function verdictBoardMemo(c, f) {
    const court = first(c.courtName) || "ศาลปกครอง" + BLANK;
    const red = first(c.redCaseNo) || BLANK;
    const opinion = function (no, role, title, text) {
      return Object.assign(signer(person(role), title), { no: no, title: "ความเห็น" + title, text: text });
    };
    return {
      title: "บันทึกเสนอคณะกรรมการ ป.ป.ท.",
      model: docs().memo({
        division: DIVISION,
        docNo: first(f("no"), c.l9InternalDocNo) || "รอออกเลข",
        docDate: longDate(first(f("date"), c.l9SentDate)),
        subject: "ขอเสนอพิจารณาการอุทธรณ์คำพิพากษา" + court + " คดีหมายเลขแดงที่ " + red,
        to: "คณะกรรมการ ป.ป.ท. (ผ่านเลขาธิการคณะกรรมการ ป.ป.ท.)",
        sections: [
          { heading: "๑. เรื่องเดิม", html: para(court + " มีคำพิพากษาคดีหมายเลขดำที่ " + (first(c.blackCaseNo) || BLANK) + " คดีหมายเลขแดงที่ " + red) },
          { heading: "๒. ข้อพิจารณา", html: para(first(c.l8VerdictIssues, c.l3VerdictIssues) || BLANK) },
          { heading: "๓. ข้อเสนอ", html: para("เห็นควรนำเสนอที่ประชุมคณะกรรมการ ป.ป.ท. เพื่อพิจารณามีมติต่อไป") },
        ],
        closing: "จึงเรียนมาเพื่อโปรดพิจารณา",
        proposer: courtLawyer(),
        opinions: [
          opinion("๔", "case_group_director", "ผู้อำนวยการกลุ่มงานคดี", first(f("group"), c.l8GroupApproveNotes, c.l9GroupApproveNotes)),
          opinion("๕", "dir_legal", "ผู้อำนวยการกองกฎหมาย", first(f("director"), c.l8DirectorConsiderNotes, c.l9DirectorApproveNotes)),
        ],
      }),
    };
  }

  function complaintBoardMemo(c, f) {
    const sigs = c.l3Signatures || {};
    return {
      title: "บันทึกเสนอคณะกรรมการ ป.ป.ท. เพื่อมีมติ",
      model: docs().boardMemoFromCase(Object.assign({}, c, { l3BoardDocNo: first(f("no"), c.l3BoardDocNo, c.l3InternalDocNo) }), { groupSig: sigs.LAW0093, directorSig: sigs.LAW0094 }),
    };
  }

  /* ความเห็นควรอุทธรณ์: แบบเอกสารตามความเห็นที่เสนอ */
  function verdictOpinion(c, f) {
    return c.l8ProposedBranch === "BOARD" ? verdictBoardMemo(c, f) : verdictAppeal(c, f);
  }

  const BUILDERS = {
    verdictOpinion: verdictOpinion,
    opinionMemo: opinionMemo,
    finalLetter: finalLetter,
    verdictNotice: verdictNotice,
    inquiryLetter: inquiryLetter,
    inquiryResultLetter: inquiryResultLetter,
    requesterNotice: requesterNotice,
    stayAppeal: stayAppeal,
    verdictAppeal: verdictAppeal,
    appealReply: appealReply,
    replyLetter: replyLetter,
    appealLetter: appealLetter,
    noAppealLetter: noAppealLetter,
    verdictBoardMemo: verdictBoardMemo,
    complaintBoardMemo: complaintBoardMemo,
  };

  function build(kind, caseObj, field) {
    const builder = BUILDERS[kind];
    if (!builder) throw new Error("ไม่รู้จักแบบเอกสาร: " + kind);
    return builder(caseObj || {}, field || function () { return ""; });
  }

  /* แบบเอกสารของกระบวนงานอื่นที่อยู่คนละไฟล์ (เช่น ecmis-10-2-docs.js) ลงทะเบียนเพิ่มได้ */
  function register(kind, builder) {
    if (BUILDERS[kind]) throw new Error("มีแบบเอกสารนี้แล้ว: " + kind);
    BUILDERS[kind] = builder;
  }

  global.ECMISStepDocModels = {
    KINDS: Object.keys(BUILDERS), build: build, register: register,
    helpers: { first: first, para: para, person: person, splitName: splitName, longDate: longDate, signer: signer, ADDRESS: ADDRESS, BLANK: BLANK },
  };
})(typeof window !== "undefined" ? window : globalThis);
