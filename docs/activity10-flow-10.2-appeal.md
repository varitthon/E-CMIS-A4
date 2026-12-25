# กิจกรรมที่ 10.2 (อุทธรณ์) — Overall Flow (Role · Page · Step · Status · LAW)

> สร้าง: 2026-09-24 · ขอบเขต: `10-2-appeal-*.html` (อุทธรณ์คำสั่งไม่เปิดเผย — แยกจากส่วนหลัก 10.2)
> ตำแหน่งไฟล์: `E-CMIS-A4/docs/` — path โค้ด/หน้า (`assets/...`, `*.html`) อ้างอิงจาก `activity10/`
> ✅ ตรวจกับโค้ดแล้ว 2026-09-24: หน้า / role key / statusCode / LAW (ที่ไม่มี `*`) ทุกแถวมีอยู่จริง และสถานะปลายทาง (→) ทุกตัวถูกเขียนโดยหน้านั้นจริง (ตรง ๆ, ผ่าน `STEPS`, ฟังก์ชัน engine, หรือตาราง branch เช่น `VERDICT_BRANCHES` / `COVER_SIGNER_ROUTES`) · แถว N… (ไม่มีหน้าจอ): statusCode ที่อ้างถึงมีอยู่ในโค้ดจริง · ผัง Mermaid ทุกผังผ่านการ parse ด้วย mermaid v11
> ไฟล์คู่: [activity10-flow-10.2.md](activity10-flow-10.2.md) (ส่วนหลัก 10.2) · [activity10-flow-10.1.md](activity10-flow-10.1.md) · [activity10-flow-10.3.md](activity10-flow-10.3.md)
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
| `case_bureau_admin` | ธุรการกองบริหารคดี |
| `district_admin` | หน่วยงานในสังกัด |
| `case_bureau_director` | ผู้อำนวยการกองบริหารคดี |
| `exec_admin` / `deputy_sg` / `secgen` | ธุรการผู้บริหาร / รองเลขาธิการ / เลขาธิการ |
| `case_tracking_secretary` | เลขานุการกลุ่มงานบริหารติดตามคดี |
| `original_officer` | ผู้รับผิดชอบสำนวน |
| `appeal_ruling_subcommittee` | คณะอนุกรรมการวินิจฉัยอุทธรณ์คำสั่งไม่เปิดเผยข้อมูลฯ |
| `appeal_subcommittee_secretariat` | ฝ่ายเลขานุการคณะอนุกรรมการวินิจฉัยอุทธรณ์ |

## ภาพรวมเส้นทาง

> ปรับ 2026-12-25 ตามผัง userflow V1.0.26 · เส้นทางในเอกสารนี้ตรวจด้วยการเดินหน้าจอจริงทุกทางแยก (ดู `activity10/tests/flow-102-*.test.mjs`)

```mermaid
flowchart TD
  X7["⬛ ผู้ยื่นคำขอ ยื่นอุทธรณ์<br/>ภายใน 30 วันนับแต่ได้รับแจ้ง"]:::ext
  X7 -- หน่วยงานในสังกัด --> E1b["appeal-01b หน่วยงานในสังกัด<br/>รับอุทธรณ์ ส่งต่อส่วนกลาง"] --> E1
  X7 -- ส่วนกลาง --> E1["appeal-01 ธุรการกองบริหารคดี<br/>ออกเลขรับ รับอุทธรณ์"] --> E4["appeal-04 ผู้รับผิดชอบสำนวน<br/>แจ้งรับอุทธรณ์ (3 วันทำการ)<br/>ตรวจอุทธรณ์ (10 วันทำการ)"] --> E5["appeal-05 ฝ่ายเลขานุการฯ<br/>รับเรื่อง เสนอคณะอนุกรรมการฯ"] --> E6["appeal-06 คณะอนุกรรมการวินิจฉัยอุทธรณ์<br/>มีคำวินิจฉัย"] --> E7["appeal-07 ฝ่ายเลขานุการฯ<br/>ทำเรื่องเสนอคณะกรรมการ ป.ป.ท."] --> E9["appeal-09 ผอ.กองบริหารคดี<br/>พิจารณาลงนาม"] --> E10["appeal-10 ฝ่ายเลขานุการฯ<br/>ออกเลขส่ง เสนอรองเลขาธิการ"]
  E9 -. ส่งกลับ .-> E7
  E10 --> P1["exec-01 ธุรการผู้บริหาร<br/>รับเรื่อง"] --> P2["exec-02 รองเลขาธิการ<br/>พิจารณาเสนอเลขาธิการ"] --> P3["exec-02 เลขาธิการ<br/>ให้ความเห็นชอบ"] --> B4["⬛ คณะกรรมการ ป.ป.ท. มีมติ (เป็นที่สุด)<br/>ภายใน 60 วันนับแต่ได้รับคำอุทธรณ์"]:::ext --> E12["appeal-12 เลขานุการกลุ่มงานบริหารติดตามคดี<br/>ร่างหนังสือแจ้งผล"] --> E13["appeal-13 ผู้รับผิดชอบสำนวน<br/>แจ้งผู้อุทธรณ์ (5 วันนับแต่ได้รับมติ)"] --> Z(["🏁 สิ้นสุด"])
  classDef ext fill:#eeeeee,stroke:#999999,stroke-dasharray:5 5,color:#555555
```

## รับอุทธรณ์ วินิจฉัย และเสนอคณะกรรมการ

> ทางเข้า: รายการงาน ปุ่ม «ยื่นอุทธรณ์» ที่คำขอซึ่งปิดด้วยมติไม่อนุญาตหรืออนุญาตบางส่วน — ธุรการกองบริหารคดี/ธุรการกองกฎหมายกด = ยื่นที่ส่วนกลาง · หน่วยงานในสังกัดกด = ยื่นที่หน่วยงานในสังกัด (`Activity102.fileAppeal`)

| # | Role | Page | Step | statusCode (from → to) | Action (TH) | Next page / branch |
| --- | --- | --- | --- | --- | --- | --- |
| E1b | หน่วยงานในสังกัด `district_admin` | `10-2-appeal-01b-district-intake.html` | L2-APPEAL-INTAKE-DISTRICT | `L2_PENDING_APPEAL_INTAKE_DISTRICT` → `L2_PENDING_APPEAL_INTAKE` | รับอุทธรณ์ ส่งต่อส่วนกลาง | E1 |
| E1 | ธุรการกองบริหารคดี `case_bureau_admin` | `10-2-appeal-01-legal-admin-intake.html` | L2-APPEAL-INTAKE | → `L2_PENDING_CASE_OWNER_APPEAL_OPINION` | ออกเลขรับ ระบุผู้รับผิดชอบสำนวน (ดูภาระงานได้) | E4 |
| E4 | ผู้รับผิดชอบสำนวน `original_officer` | `10-2-appeal-04-case-owner-opinion.html` | L2-APPEAL-CASE-OWNER-OPINION | → `L2_PENDING_APPEAL_SECRETARIAT_RECEIVE` | แจ้งหนังสือรับอุทธรณ์ · ตรวจว่ารับไว้พิจารณาได้หรือไม่ · สรุปข้อเท็จจริงและส่งสำเนาหลักฐาน | E5 |
| E5 | ฝ่ายเลขานุการฯ อุทธรณ์ `appeal_subcommittee_secretariat` | `10-2-appeal-05-secretariat-receive.html` (หน้าใหม่) | L2-APPEAL-SECRETARIAT-RECEIVE | → `L2_PENDING_APPEAL_RULING` | รับเรื่อง กำหนดวันประชุมและวาระ | E6 |
| E6 | คณะอนุกรรมการวินิจฉัยอุทธรณ์ `appeal_ruling_subcommittee` | `10-2-appeal-06-subcommittee-ruling.html` | L2-APPEAL-RULING | → `L2_PENDING_APPEAL_MEMO` | คำวินิจฉัย: ไม่รับไว้พิจารณา (ระบุเหตุ) / ยกอุทธรณ์ / ให้เปิดเผยทั้งหมด / ให้เปิดเผยบางส่วน | E7 |
| E7 | ฝ่ายเลขานุการฯ อุทธรณ์ `appeal_subcommittee_secretariat` | `10-2-appeal-07-secretariat-memo.html` | L2-APPEAL-SECRETARIAT-MEMO | → `L2_PENDING_BUREAU_DIRECTOR_BOARD_PROPOSE` | ทำเรื่องเสนอและลงนาม (ไม่ออกเลข) | E9 |
| E9 | ผอ.กองบริหารคดี `case_bureau_director` | `10-2-appeal-09-case-bureau-director-board-propose.html` | L2-APPEAL-BOARD-PROPOSE | → `L2_PENDING_APPEAL_DISPATCH` / ส่งกลับ `L2_PENDING_APPEAL_MEMO` | พิจารณาลงนามอย่างเดียว หรือส่งกลับผู้ร่างพร้อมเหตุผล | E10 / E7 |
| E10 | ฝ่ายเลขานุการฯ อุทธรณ์ `appeal_subcommittee_secretariat` | `10-2-appeal-10-secretariat-dispatch.html` (หน้าใหม่) | L2-APPEAL-DISPATCH | → `L2_APPEAL_SUBMITTED_TO_BOARD` | ออกเลขส่ง เสนอรองเลขาธิการ | exec-01 (`APPEAL_TO_BOARD`) |
| P1–P3 | ธุรการผู้บริหาร → รองเลขาธิการ → เลขาธิการ | `exec-01-admin-receive.html`, `exec-02-propose.html` | execRoute RECEIVE → PROPOSE → APPROVE | `L2_APPEAL_SUBMITTED_TO_BOARD` (ความคืบหน้าอยู่ที่ `execRoute.stage`) | คนละขั้นตามลำดับ ไม่ใช่ผู้ใดผู้หนึ่ง | รอมติ |
| B4 | ธุรการกองบริหารคดี `case_bureau_admin` | รายการงาน (ป๊อปอัปมติ) | — | → `L2_PENDING_APPEAL_NOTICE_DRAFT` | มติ: ไม่รับไว้พิจารณา / ยกอุทธรณ์ / เปิดเผย / เปิดเผยบางส่วน | E12 |

## แจ้งผลอุทธรณ์

| # | Role | Page | Step | statusCode (from → to) | Action (TH) | Next page / branch |
| --- | --- | --- | --- | --- | --- | --- |
| E12 | เลขานุการกลุ่มงานบริหารติดตามคดี `case_tracking_secretary` | `10-2-appeal-12-tracking-secretary-notice-draft.html` | L2-APPEAL-NOTICE-DRAFT-2 | → `L2_PENDING_APPEAL_CASE_OWNER_NOTIFY` | ร่างหนังสือแจ้งผลและแจ้งคำวินิจฉัยถึงผู้รับผิดชอบสำนวน | E13 |
| E13 | ผู้รับผิดชอบสำนวน `original_officer` | `10-2-appeal-13-case-owner-notify-appellant.html` | L2-APPEAL-CASE-OWNER-NOTIFY | → `L2_APPEAL_CASE_CLOSED_NOTIFIED` | แจ้งผู้อุทธรณ์ · เลขส่งออกโดยธุรการสารบรรณกลางหรือหน่วยงานในสังกัด | 🏁 |

## Terminal / Waiting statuses

| ประเภท | statusCode |
| --- | --- |
| 🏁 Terminal | `L2_APPEAL_CASE_CLOSED_NOTIFIED` |
| ⬛ รอภายนอก | `L2_APPEAL_SUBMITTED_TO_BOARD` หลังเลขาธิการให้ความเห็นชอบ — บันทึกมติจากรายการงาน |
