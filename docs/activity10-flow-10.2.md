# กิจกรรมที่ 10.2 — Overall Flow (Role · Page · Step · Status · LAW)

> สร้าง: 2026-09-24 · ขอบเขต: `10-2-*.html` (ส่วนหลัก — อุทธรณ์แยกไปที่ [activity10-flow-10.2-appeal.md](activity10-flow-10.2-appeal.md))
> ตำแหน่งไฟล์: `E-CMIS-A4/docs/` — path โค้ด/หน้า (`assets/...`, `*.html`) อ้างอิงจาก `activity10/`
> ✅ ตรวจกับโค้ดแล้ว 2026-09-24: หน้า / role key / statusCode / LAW (ที่ไม่มี `*`) ทุกแถวมีอยู่จริง และสถานะปลายทาง (→) ทุกตัวถูกเขียนโดยหน้านั้นจริง (ตรง ๆ, ผ่าน `STEPS`, ฟังก์ชัน engine, หรือตาราง branch เช่น `VERDICT_BRANCHES` / `COVER_SIGNER_ROUTES`) · แถว N… (ไม่มีหน้าจอ): statusCode ที่อ้างถึงมีอยู่ในโค้ดจริง · ผัง Mermaid ทุกผังผ่านการ parse ด้วย mermaid v11
> ไฟล์คู่: [activity10-flow-10.2-appeal.md](activity10-flow-10.2-appeal.md) (10.2 อุทธรณ์) · [activity10-flow-10.1.md](activity10-flow-10.1.md) · [activity10-flow-10.3.md](activity10-flow-10.3.md)
>
> **แหล่งข้อมูลหลัก (ยึดโค้ดเป็นหลัก):** `assets/ecmis-10-2.js` (`STEPS` / `ROUTES`) + patch `Activity102.advance()` ในแต่ละหน้า
>
> **หมายเหตุ LAW index:** ไม่มี `*` = เขียนอยู่ใน HTML ของหน้า · มี `*` = อนุมานจากเอกสาร
> `FT` = [10-2-full-test-flow.md](../activity10/docs/backup-test-flow-2026-10-02/10-2-full-test-flow.md) · `AT` = [10-2-appeal-test-flow.md](../activity10/docs/backup-test-flow-2026-10-02/10-2-appeal-test-flow.md) · `P2` = [10-2-part2-page-reference.md](../activity10/docs/10-2-part2-page-reference.md) · `DIO` = `10.2 mockup/TO-BE10.2-swimlane-split.drawio`
> "(ใหม่)" = ขั้นตอนที่เพิ่มใน TO-BE ไม่มีรหัส LAW ใน AS-IS
>
> **สัญลักษณ์ในผัง:** กล่องทึบ = มีหน้าจอ · กล่องเส้นประสีเทา = ⬛ ไม่มีหน้าจอ (ภายนอก / ระบบจำลอง / ยังไม่สร้าง) ·
> ข้าวหลามตัด = จุดตัดสินใจ · กล่องมุมมน = ทางออก / ส่งต่อ · เส้นประ = ตีกลับ หรือ ทางแยกรอง
> **แถว N…** ในตาราง = ขั้นตอน ⬛ ไม่มีหน้าจอ (ใส่เพื่อให้ flow ครบตามผัง AS-IS / TO-BE)
>
> **Inbox label (ก่อน → หลัง):** ข้อความสถานะ (ฟิลด์ `status`) ที่ `01-work-inbox.html` แสดงเป็นแบดจ์ในคอลัมน์สถานะ —
> **ก่อน** = ข้อความที่เห็นในกล่องงานขณะรอขั้นนี้ · **หลัง** = ข้อความหลังขั้นนี้ทำเสร็จ (หลายผลลัพธ์เรียงตามลำดับใน statusCode) ·
> «x/y», «n หน่วยงาน», «เลขพัสดุ» = ค่าที่ระบบเติมตอนรันจริง · (console snippet) = ข้อความจาก snippet ทดสอบ เพราะไม่มีหน้าจอเขียน
> **แบดจ์เสริมข้างสถานะ (＋):** แสดงเมื่อมีมติแล้ว (ตั้งแต่ 10-2-06) และไม่อยู่ในช่วงรอผู้บริหารตอบ (`PRE_SECGEN_RESPONSE_STATUS_CODES`)
> `B1` = แบดจ์มติ «อนุญาตเปิดเผย» / «อนุญาตเปิดเผยบางส่วน» / «ไม่อนุญาตเปิดเผย» / «อื่นๆ» · `B2` = แบดจ์สถานะคดี «คดีเสร็จสิ้นแล้ว» / «อยู่ระหว่างไต่สวน»

## Roles

| Code key | บทบาท |
| --- | --- |
| `admin_legal` | เจ้าหน้าที่ธุรการกองกฎหมาย |
| `dir_legal` | ผู้อำนวยการกองกฎหมาย |
| `group_director` | ผู้อำนวยการกลุ่มงานความเห็นแย้ง |
| `sub_secretariat` | ฝ่ายเลขานุการคณะอนุกรรมการพิจารณากลั่นกรองฯ |
| `subcommittee_screen` | คณะอนุกรรมการพิจารณากลั่นกรองการเปิดเผยข้อมูลข่าวสาร |
| `deputy_sg` | รองเลขาธิการ ป.ป.ท. ผู้ดูแลกองกฎหมาย |
| `secgen` | เลขาธิการ คณะกรรมการ ป.ป.ท. |
| `exec_admin` | ธุรการผู้บริหาร |
| `assist_sg` | ผู้ช่วยเลขาธิการ |
| `unit_admin` | ธุรการสำนัก/กอง ผู้รับผิดชอบสำนวน |

## ภาพรวมเส้นทาง

> ปรับ 2026-12-25 ตามผัง userflow V1.0.26 · เส้นทางในเอกสารนี้ตรวจด้วยการเดินหน้าจอจริงทุกทางแยก (ดู `activity10/tests/flow-102-*.test.mjs`)

```mermaid
flowchart TD
  X1["⬛ ผู้ยื่นคำขอ → สำนัก/กองผู้รับผิดชอบ<br/>ตรวจคำขอ ส่งกองกฎหมาย"]:::ext --> A0["02 ธุรการกองกฎหมาย<br/>รับคำขอ"] --> A1["10-2-01 ผอ.กองกฎหมาย<br/>มอบหมายฝ่ายเลขานุการฯ"] --> A3{"10-2-03 ฝ่ายเลขานุการฯ<br/>บรรจุวาระ ?"}
  A3 -- บรรจุวาระ --> A6["10-2-06 คณะอนุกรรมการมีมติ<br/>จัดทำบันทึกผลมติ"] --> A8["10-2-08 ผอ.กองกฎหมาย<br/>พิจารณาลงนาม"] --> A9["10-2-09 ธุรการ<br/>ออกเลขส่ง"] --> X2["exec-01 ธุรการผู้บริหาร<br/>รับเรื่อง"] --> A32["10-2-32 รองเลขาธิการ"] --> A31["10-2-31 เลขาธิการ<br/>ให้ความเห็นชอบ"] --> C25{"10-2-25 ฝ่ายเลขานุการฯ<br/>คดีแล้วเสร็จ ?"}
  A8 -. ส่งกลับ .-> A6
  A3 -- ไม่บรรจุวาระ --> D11
  C25 -- แล้วเสร็จ --> D11
  C25 -- ยังไม่แล้วเสร็จ --> C27["10-2-27 ผอ.กลุ่มงาน<br/>ตรวจร่างหนังสือ"] --> C26["10-2-26 ผอ.กองกฎหมาย<br/>พิจารณาลงนาม"] --> C29["10-2-29 ธุรการ<br/>ออกเลขส่ง"] --> X3["exec-01 ธุรการผู้บริหาร<br/>รับเรื่อง เลือกผู้เสนอ"] --> X4["exec-02 ผู้ช่วย/รอง/เลขาธิการ<br/>ผู้ใดผู้หนึ่ง เสนอ"] --> B2["⬛ คณะกรรมการ ป.ป.ท. มีมติ"]:::ext --> C30["10-2-30 ฝ่ายเลขานุการฯ<br/>บันทึกผลมติ"] --> D11
  C27 -. ส่งกลับ .-> C25
  C26 -. ส่งกลับ .-> C25
  D11["10-2-11 ฝ่ายเลขานุการฯ<br/>ทำหนังสือแจ้งมติ / บันทึกตอบข้อหารือ"] --> D13["10-2-13 ผอ.กองกฎหมาย<br/>พิจารณาลงนาม"] --> D14["10-2-14 ธุรการ<br/>ออกเลขส่ง ส่งสำนัก/กอง"] --> D38["10-2-38 ธุรการสำนัก/กอง<br/>จัดส่งหนังสือถึงผู้ยื่นคำขอ"] --> E(["🏁 สิ้นสุด (อุทธรณ์ได้ภายใน 30 วัน)"])
  D13 -. ส่งกลับ .-> D11
  classDef ext fill:#eeeeee,stroke:#999999,stroke-dasharray:5 5,color:#555555
```

มติไม่อนุญาตไม่มีเส้นทางแยก — ทุกมติแยกตาม "คดีแล้วเสร็จ ?" อย่างเดียว

## A. รับคำขอ มีมติ และเสนอผู้บริหาร

| # | Role | Page | Step | statusCode (from → to) | Action (TH) | Next page / branch |
| --- | --- | --- | --- | --- | --- | --- |
| A0 | ธุรการกองกฎหมาย `admin_legal` | `02-board-intake.html` | LAW0037 | (เรื่องใหม่) → `L2_PENDING_DIRECTOR_ASSIGN` | รับคำขอที่สำนัก/กองส่งมา | A1 |
| A1 | ผอ.กองกฎหมาย `dir_legal` | `10-2-01-legal-director-assign.html` | LAW0038 | `L2_PENDING_DIRECTOR_ASSIGN` → `L2_PENDING_SECRETARIAT_OPINION` | มอบหมายฝ่ายเลขานุการฯ โดยตรง (ดูภาระงานได้) และลงนาม | A3 |
| A3 | ฝ่ายเลขานุการฯ `sub_secretariat` | `10-2-03-secretariat-opinion.html` | LAW0040 | → `L2_PENDING_SUBCOMMITTEE` / `L2_PENDING_NOTICE_DRAFT` | ทำความเห็น เลือกบรรจุวาระหรือไม่ | บรรจุ → A6 · ไม่บรรจุ → D1 |
| A6 | ฝ่ายเลขานุการฯ `sub_secretariat` | `10-2-06-subcommittee-resolution.html` | LAW0044 | → `L2_PENDING_DIRLEGAL_OPINION` | บันทึกมติ จัดทำบันทึกผลมติ ลงนาม (ไม่ออกเลข) | A8 |
| A8 | ผอ.กองกฎหมาย `dir_legal` | `10-2-08-legal-director-propose.html` | LAW0045.1 | → `L2_PENDING_DISPATCH` / ส่งกลับ `L2_PENDING_SUBCOMMITTEE` | พิจารณาลงนาม หรือส่งกลับผู้ร่างพร้อมเหตุผล | A9 / A6 |
| A9 | ธุรการกองกฎหมาย `admin_legal` | `10-2-09-legal-admin-dispatch.html` | L2-DISPATCH | → `L2_PENDING_DEPUTY_SG_OPINION` | ออกเลขส่ง เสนอธุรการผู้บริหาร | exec-01 (`DISCLOSURE_TO_SECGEN`) |
| A32 | รองเลขาธิการ `deputy_sg` | `10-2-32-deputy-sg-opinion-sign.html` | L2-DEPUTY-SG-OPINION | → `L2_PENDING_SECGEN_OPINION` | ให้ความเห็นและลงนาม | A31 |
| A31 | เลขาธิการ `secgen` | `10-2-31-secgen-opinion-sign.html` | L2-SECGEN-OPINION | → `L2_SECGEN_RESOLVED` | ให้ความเห็นชอบและลงนาม | C1 |

## C. คดียังไม่แล้วเสร็จ — เสนอคณะกรรมการ ป.ป.ท.

| # | Role | Page | Step | statusCode (from → to) | Action (TH) | Next page / branch |
| --- | --- | --- | --- | --- | --- | --- |
| C1 | ฝ่ายเลขานุการฯ `sub_secretariat` | `10-2-25-secretariat-committee-memo-draft.html` | L2-COMMITTEE-MEMO-DRAFT | `L2_SECGEN_RESOLVED` / `L2_PENDING_COMMITTEE_MEMO_DRAFT` → `L2_PENDING_NOTICE_DRAFT` / `L2_PENDING_COMMITTEE_DIRECTOR_OPINION` | เลือกคดีแล้วเสร็จหรือไม่ · ยังไม่แล้วเสร็จ = ทำเรื่องเสนอ | แล้วเสร็จ → D1 · ยังไม่ → C2 |
| C2 | ผอ.กลุ่มงานความเห็นแย้ง `group_director` | `10-2-27-group-director-committee-approve.html` | L2-COMMITTEE-GROUP-APPROVE | → `L2_PENDING_COMMITTEE_DIRECTOR_OPINION_APPROVED` / ส่งกลับ `L2_PENDING_COMMITTEE_MEMO_DRAFT` | ตรวจร่างหนังสือ | C3 / C1 |
| C3 | ผอ.กองกฎหมาย `dir_legal` | `10-2-26-legal-director-committee-opinion.html` | L2-COMMITTEE-DIRECTOR-OPINION | → `L2_PENDING_COMMITTEE_DISPATCH` / ส่งกลับ `L2_PENDING_COMMITTEE_MEMO_DRAFT` | พิจารณาลงนาม | C4 / C1 |
| C4 | ธุรการกองกฎหมาย `admin_legal` | `10-2-29-legal-admin-committee-dispatch.html` | L2-COMMITTEE-DISPATCH | → `L2_READY_FOR_BOARD_ROUND2` | ออกเลขส่ง เสนอธุรการผู้บริหาร | exec-01 → exec-02 (`DISCLOSURE_TO_BOARD` ผู้ใดผู้หนึ่ง) |
| C5 | ฝ่ายเลขานุการฯ `sub_secretariat` | รายการงาน (ป๊อปอัปมติ) / `10-2-30-legal-admin-receive-board-round2.html` | L2-RECEIVE-BOARD-ROUND2 | `L2_READY_FOR_BOARD_ROUND2` / `L2_BOARD_RESOLVED_ROUND2` → `L2_PENDING_NOTICE_DRAFT` | บันทึกผลมติคณะกรรมการ ป.ป.ท. | D1 |

## D. แจ้งผลการพิจารณา (ชุดเดียวทุกมติ)

| # | Role | Page | Step | statusCode (from → to) | Action (TH) | Next page / branch |
| --- | --- | --- | --- | --- | --- | --- |
| D1 | ฝ่ายเลขานุการฯ `sub_secretariat` | `10-2-11-secretariat-disclose-partial-notice-draft.html` | L2-NOTICE-DRAFT | `L2_PENDING_NOTICE_DRAFT` → `L2_PENDING_NOTICE_SIGN` | ทำหนังสือแจ้งมติ หรือบันทึกตอบข้อหารือ | D2 |
| D2 | ผอ.กองกฎหมาย `dir_legal` | `10-2-13-legal-director-disclose-partial-notice-sign.html` | L2-NOTICE-SIGN | → `L2_PENDING_NOTICE_DISPATCH` / ส่งกลับ `L2_PENDING_NOTICE_DRAFT` | พิจารณาลงนาม | D3 / D1 |
| D3 | ธุรการกองกฎหมาย `admin_legal` | `10-2-14-legal-admin-disclose-partial-notice-dispatch.html` | L2-NOTICE-DISPATCH | → `L2_PENDING_UNIT_NOTIFY` | ออกเลขส่ง ส่งสำนัก/กองที่ส่งคำร้อง (เพิ่มรายการแจ้งหน่วยงานภายใน) | D4 |
| D4 | ธุรการสำนัก/กอง `unit_admin` | `10-2-38-unit-admin-notify.html` | L2-UNIT-NOTIFY | → `L2_CASE_CLOSED_NOTICE_SENT` | ออกเลขส่ง จัดส่งหนังสือถึงผู้ยื่นคำขอ | 🏁 |

## Terminal / Waiting statuses

| ประเภท | statusCode |
| --- | --- |
| 🏁 Terminal | `L2_CASE_CLOSED_NOTICE_SENT` (สำนวนเดิมที่ปิดก่อน 2026-12-25 ยังมี `L2_CASE_CLOSED_DENY_ASSIGNED` / `L2_CASE_CLOSED_DISCLOSE_ASSIGNED`) |
| ⬛ รอภายนอก | `L2_READY_FOR_BOARD_ROUND2` หลังผู้บริหารเสนอแล้ว — ฝ่ายเลขานุการฯ บันทึกมติจากรายการงาน |

## หน้าที่ตัด (2026-12-25) — ไฟล์เดิมเปิดหน้าที่แทนโดยคงเลขสำนวน

| หน้าเดิม | หน้าที่แทน | สำนวนที่ค้าง |
| --- | --- | --- |
| 10-2-02 | 10-2-03 | `L2_PENDING_GROUP_ASSIGN` → `L2_PENDING_SECRETARIAT_OPINION` |
| 10-2-10 | 10-2-25 | `L2_DEPUTY_SG_RESOLVED` → `L2_SECGEN_RESOLVED` |
| 10-2-15 / 10-2-22 | 10-2-11 | ชุดไม่อนุญาตและชุดคดีแล้วเสร็จ → `L2_PENDING_NOTICE_DRAFT` |
| 10-2-16 / 10-2-23 / 10-2-37 | 10-2-13 | 〃 |
| 10-2-17 / 10-2-24 | 10-2-14 | 〃 |

## TOR 10.2 — ส่วนที่เพิ่ม (ไม่มีหน้าใหม่ ไม่แก้ schema — mapping: [tor10-p1-db-flow-changes.md](tor10-p1-db-flow-changes.md) §4–§5, §7.6)

| TOR | ที่เพิ่ม | หน้า | DB (คอลัมน์เดิม) |
| --- | --- | --- | --- |
| 10.2.1.1(2) | รับคำอุทธรณ์เป็นเรื่องใหม่ (หมวด 10.2.2 → `L2_PENDING_APPEAL_INTAKE`; ช่องเลขคำขอเดิมเติมอัตโนมัติจากสำนวนที่เลือก แก้ได้) · ปุ่ม "ยื่นอุทธรณ์" ที่คิวงานของคำขอ DENY/PARTIAL ที่ปิดแล้ว พาไปหน้า `10-2-appeal-01` | `02-board-intake` · `01-work-inbox` | `tbl_law_disclosure_appeal` (สร้างคำร้องตั้งต้นใน `tbl_law_disclosure_request`) |
| 10.2.1.2 | ต้นทาง: ส่วนกลาง/เขต 1–9 (เขตคำนวณจากช่องทางยื่น) · วันที่รับกรอกครั้งเดียว · วันครบกำหนดแก้ได้ (ตั้งต้น +15 วัน, อุทธรณ์ +30 วัน) · ผู้อุทธรณ์แก้ได้ที่ `10-2-appeal-01` | `02-board-intake` · `10-2-appeal-01` | `tcz_id`, `tldr_channel_other`, `tldr_received_date`, `tldr_due_date`, `tldap_*` |
| 10.2.1.2 แสดงผล | **แถบหัวเรื่อง** (วันที่รับ / ครบกำหนด / หน่วยงานที่เสนอ) แสดงที่หน้า 10-2-xx **ทุกหน้า** รวมหน้าที่เพิ่งเพิ่ม (เช่น 10-2-13) และ `10-2-appeal-*` — `ECMIS102.renderCaseMeta` ทำงานผ่าน init กลาง ใช้ได้แม้หน้าไม่มีตำแหน่งวางโดยเฉพาะ | ทุกหน้า 10-2-xx | – |
| 10.2.4 | แจ้งเตือนครบกำหนด (SLA ≤7 วัน/เกินกำหนด = แดง, ≤15 = เหลือง) · อุทธรณ์ +3 วันแจ้งผู้อุทธรณ์ / +10 วันความเห็น | ทุกหน้า (กระดิ่ง) | คำนวณสด |
| 10.2.5 | `10-2-30` ประเภทมติบอร์ดรอบ 2 + ข้อความ · `10-2-appeal-12` การ์ดบันทึกมติคณะกรรมการต่อคำอุทธรณ์ | `10-2-30`, `10-2-appeal-12` | `tbl_law_disclosure_resolution`, `tbl_law_disclosure_appeal_step` |
| 10.2.6 / 10.1.9 | ดรอปดาวน์กอง/สำนักเจ้าของสำนวนมี "สำนักงาน ป.ป.ท. เขต 1–9" · **ส่งมอบที่ 10-2-14 เพิ่มรายการแจ้งหน่วยงานภายใน** → ขึ้นแท็บ "หนังสือแจ้งจากหน่วยงานอื่น" ของหน่วยผู้รับ + กระดิ่ง (10-2-09/14/29 ส่งผู้บริหาร/ผู้ยื่นคำขอ จึงไม่นับเป็นหน่วยภายใน) | `10-2-17`, `10-2-24`, `01-work-inbox` | `tbl_law_disclosure_dispatch` / `tbl_law_disclosure_notice` |
| 10.2.7.1 | แนบไฟล์หลายไฟล์ที่ `10-2-06`, `10-2-30`, `10-2-31` · ทำเครื่องหมาย "เอกสารลับ" ต่อไฟล์ที่ intake | หน้าดังกล่าว | `tbl_law_disclosure_document` |
| 10.2.7.3 | สิทธิ์เห็นตามบทบาท/หน่วย (`VISIBILITY_RULES`) ที่รายการ/ตัวนับ/ค้นหา + เอกสารลับเปิดได้เฉพาะฝ่ายกฎหมาย · **เปิดหน้า 10-2-xx ด้วย `?id=` โดยตรงโดยไม่มีสิทธิ์ → Swal "ไม่มีสิทธิ์เข้าถึง" กลับ inbox + บันทึก `DENIED_OPEN`** · เป็นกติกาในแอป (ต้องให้ ป.ป.ท. ยืนยัน) | `01-work-inbox` + ทุกหน้า 10-2-xx | `tbl_law_disclosure_access_log` |
| 10.2.7.4 | ค้นหาด้วยชื่อผู้ขอ / เลขคำขอที่เกี่ยวข้อง / เลขศาล | `01-work-inbox` | query |
| Upload | ทุกช่องแนบไฟล์รับ PDF, DOC, DOCX, XLS, XLSX, PNG, JPG, JPEG | ทุกหน้า | `tbl_law_disclosure_document` |

**ยังไม่อยู่ในรอบนี้:** สถิติ/แดชบอร์ด (10.2.7.2)

### หมายเหตุ — ป๊อปอัปมติคณะกรรมการ ป.ป.ท.

มติบันทึกหลังผู้บริหารเสนอเรื่องแล้วเท่านั้น (exec-02 เสร็จ) โดยฝ่ายเลขานุการฯ จากรายการงาน ไปที่ `L2_PENDING_NOTICE_DRAFT`
