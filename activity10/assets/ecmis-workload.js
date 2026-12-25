/* ECMIS — ดูภาระงานของแต่ละคนก่อนมอบหมาย (2026-12-24)
   ใส่ data-workload ที่ <select> ผู้รับมอบหมาย (ข้อความตัวเลือก = "ชื่อ (ตำแหน่ง)")
   → ปุ่ม "ดูภาระงาน" ข้างช่อง + บรรทัดสรุปของคนที่เลือกอยู่ + แผงข้างรายคน กด "เลือกคนนี้" ได้จากแผง
   นับจาก Activity10.getCases(): งานที่ค้างอยู่ = เรื่องอยู่ที่คนนั้นตอนนี้ ·
   รับผิดชอบ = Activity10.caseOwnerOf (รวมเรื่องที่ส่งต่อไปขั้นอื่นแล้วแต่ยังไม่ปิด)
   ต้องโหลดหลัง ecmis-activity10.js · สไตล์อยู่ใน ecmis-page-frame.css (.wl-*) */
(function (global) {
  "use strict";
  if (global.ECMISWorkload) return;

  const DUE_SOON_DAYS = 7;
  const DAY_MS = 86400000;
  const HOLDER_ROLES = ["legal_officer", "case_legal_officer", "original_officer", "sub_secretariat"];
  const STATE_LABEL = { overdue: "เกินกำหนด", soon: "ใกล้ครบกำหนด", normal: "" };
  const COUNTERS = [
    ["holding", "รอดำเนินการ", ""],
    ["owned", "ในความรับผิดชอบ", ""],
    ["dueSoon", "ใกล้ครบกำหนด", "is-soon"],
    ["overdue", "เกินกำหนด", "is-over"],
  ];

  /* --------------------------------------------------------------- การนับ (ไม่แตะ DOM) */
  function plainName(full) {
    return String(full || "").replace(/\s*\(.*$/, "").replace(/\s+/g, " ").trim();
  }

  function personKey(full) {
    return plainName(full).replace(/\s/g, "");
  }

  function positionOf(full) {
    const m = /\((.*)\)\s*$/.exec(String(full || ""));
    return m ? m[1] : "";
  }

  function daysBetween(fromIso, toIso) {
    const parse = function (iso) {
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
      return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN;
    };
    return Math.round((parse(toIso) - parse(fromIso)) / DAY_MS);
  }

  function dueState(due, today) {
    const left = daysBetween(today, due);
    if (isNaN(left)) return "normal";
    if (left < 0) return "overdue";
    return left <= DUE_SOON_DAYS ? "soon" : "normal";
  }

  function toRow(kase, key, today) {
    const raw = kase.officerDeadline || kase.dueDate || "";
    const due = isNaN(daysBetween(today, raw)) ? "" : raw;
    return {
      id: kase.id,
      title: kase.title || "-",
      step: kase.status || "-",
      due: due,
      state: dueState(due, today),
      isHolding: HOLDER_ROLES.indexOf(kase.assignedRole) >= 0 && personKey(kase.officer) === key,
    };
  }

  function byDue(a, b) {
    if (a.due === b.due) return 0;
    if (!a.due) return 1;
    if (!b.due) return -1;
    return a.due < b.due ? -1 : 1;
  }

  function openCases(cases) {
    const seen = new Set();
    return (cases || []).filter(function (c) {
      if (!c || !c.id || seen.has(c.id) || global.Activity10.isCaseClosed(c)) return false;
      seen.add(c.id);
      return true;
    });
  }

  /* people = ["ชื่อ (ตำแหน่ง)", ...] → [{ name, position, holding, owned, dueSoon, overdue, cases }] ลำดับเดิม */
  function summarize(cases, people, today) {
    const open = openCases(cases);
    return (people || []).map(function (full) {
      const key = personKey(full);
      const rows = open
        .filter(function (c) { return personKey(global.Activity10.caseOwnerOf(c)) === key; })
        .map(function (c) { return toRow(c, key, today); })
        .sort(byDue);
      const count = function (test) { return rows.filter(test).length; };
      return {
        name: plainName(full),
        position: positionOf(full),
        holding: count(function (r) { return r.isHolding; }),
        owned: rows.length,
        dueSoon: count(function (r) { return r.state === "soon"; }),
        overdue: count(function (r) { return r.state === "overdue"; }),
        cases: rows,
      };
    });
  }

  /* --------------------------------------------------------------- หน้าจอ */
  function todayIso() {
    const d = new Date();
    const pad = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function button(className, text) {
    const b = el("button", className, text);
    b.type = "button";
    return b;
  }

  function optionsOf(select) {
    return Array.from(select.options)
      .filter(function (o) { return o.value && !o.disabled; })
      .map(function (o) { return { value: o.value, text: o.textContent.replace(/\s+/g, " ").trim() }; });
  }

  function loadSummary(select) {
    const options = optionsOf(select);
    const texts = options.map(function (o) { return o.text; });
    return summarize(global.Activity10.getCases(), texts, todayIso()).map(function (p, i) {
      return Object.assign({ value: options[i].value }, p);
    });
  }

  function caseItem(c) {
    const item = el("li", "wl-case");
    const top = el("div", "wl-case-top");
    top.appendChild(el("span", "wl-case-id", c.id));
    const dueText = c.due ? "ครบกำหนด " + global.Activity10.formatDisplayDate(c.due) : "ไม่มีวันครบกำหนด";
    const label = STATE_LABEL[c.state];
    top.appendChild(el("span", "wl-due is-" + c.state, label ? label + " · " + dueText : dueText));
    item.appendChild(top);
    item.appendChild(el("div", "wl-case-title", c.title));
    item.appendChild(el("div", "wl-case-step", c.step));
    return item;
  }

  function caseList(person) {
    if (!person.cases.length) return el("p", "wl-empty", "ไม่มีสำนวนในความรับผิดชอบ");
    const list = el("ul", "wl-cases");
    person.cases.forEach(function (c) { list.appendChild(caseItem(c)); });
    return list;
  }

  function statsRow(person) {
    const stats = el("div", "wl-stats");
    COUNTERS.forEach(function (c) {
      const n = person[c[0]];
      const stat = el("div", "wl-stat" + (c[2] && n ? " " + c[2] : ""));
      stat.appendChild(el("b", "", String(n)));
      stat.appendChild(el("span", "", c[1]));
      stats.appendChild(stat);
    });
    return stats;
  }

  function personCard(person, isPicked, onPick) {
    const box = el("details", "wl-person" + (isPicked ? " is-picked" : ""));
    const head = el("summary", "wl-person-head");
    const who = el("div", "wl-who");
    who.appendChild(el("span", "wl-name", person.name));
    if (person.position) who.appendChild(el("span", "wl-pos", person.position));
    head.appendChild(who);
    head.appendChild(statsRow(person));
    box.appendChild(head);
    box.appendChild(caseList(person));
    const pick = button("btn btn-secondary wl-pick", isPicked ? "เลือกแล้ว" : "เลือก");
    pick.disabled = isPicked;
    pick.addEventListener("click", function () { onPick(person); });
    const row = el("div", "wl-row");
    row.appendChild(box);
    row.appendChild(pick);
    return row;
  }

  function panelHead(dialog) {
    const head = el("div", "wl-head");
    head.appendChild(el("h2", "wl-title", "ภาระงานรายบุคคล"));
    const close = button("wl-close", "ปิด");
    close.addEventListener("click", function () { dialog.close(); });
    head.appendChild(close);
    return head;
  }

  function openPanel(select) {
    const dialog = el("dialog", "wl-panel");
    dialog.setAttribute("aria-label", "ภาระงานรายบุคคล");
    dialog.appendChild(panelHead(dialog));
    dialog.appendChild(el("p", "wl-note", "เลือกชื่อเพื่อแสดงรายการสำนวน · ใกล้ครบกำหนด = ภายใน " + DUE_SOON_DAYS + " วัน"));
    const body = el("div", "wl-body");
    loadSummary(select).forEach(function (person) {
      body.appendChild(personCard(person, person.value === select.value, function (p) {
        select.value = p.value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
        dialog.close();
        select.focus();
      }));
    });
    dialog.appendChild(body);
    dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener("close", function () { dialog.remove(); });
    document.body.appendChild(dialog);
    dialog.showModal();
  }

  function attach(select) {
    if (!select || select.dataset.workloadReady) return;
    select.dataset.workloadReady = "1";
    const row = el("div", "wl-field");
    select.parentNode.insertBefore(row, select);
    row.appendChild(select);
    const open = button("btn btn-secondary wl-open", "ตรวจสอบภาระงาน");
    row.appendChild(open);
    const line = el("div", "wl-line");
    line.setAttribute("aria-live", "polite");
    row.parentNode.insertBefore(line, row.nextSibling);

    const refresh = function () {
      const person = loadSummary(select).find(function (p) { return p.value === select.value; });
      line.textContent = person
        ? COUNTERS.map(function (c) { return c[1] + " " + person[c[0]]; }).join(" · ")
        : "";
    };
    open.addEventListener("click", function () { openPanel(select); });
    select.addEventListener("change", refresh);
    /* หน้าที่เติมรายชื่อทีหลัง */
    if (global.MutationObserver) new global.MutationObserver(refresh).observe(select, { childList: true });
    refresh();
  }

  function attachAll() {
    document.querySelectorAll("select[data-workload]").forEach(attach);
  }

  global.ECMISWorkload = {
    personKey: personKey,
    summarize: summarize,
    attach: attach,
    attachAll: attachAll,
  };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () {
      global.setTimeout(attachAll, 0); /* หลังสคริปต์ของหน้าเติมค่าเดิมเสร็จ */
    });
    else attachAll();
  }
})(typeof window !== "undefined" ? window : globalThis);
