# PlainSight

Snap a label or document, hear a simple explanation, and act on it.
PlainSight helps elderly and low-vision users — and anyone who does not want
to retype — read everyday documents: medicine labels, food labels, bills,
civic documents, shopping receipts, notice boards, menus, debt books,
schedules, parcel labels, invitations, tickets, shopping lists, meters,
shop stock, important documents, homework, and report cards. One photo is
detected automatically, read aloud, and recorded as a reminder, checklist,
or expense record with no manual save step.

These documents are sensitive, so PlainSight is designed to read on the
user's device with the local VisionPsy2 vision model — no account, no cloud.

## Status

Public flow demo with honestly labelled fictional samples:
https://vexorhq.github.io/plainsight/
The local VisionPsy2 pipeline lives in `pipeline/` and is prepared for the
VisionPsy Hackathon submission window, 11–17 January 2027. No real model
result is claimed in this demo; see `RESULTS.md`.

## Run locally

```bash
npm install
npm run dev
```

## The PlainSight ecosystem

One app, seven connected sub-projects sharing one set of on-device data and
one local VisionPsy2 pipeline: Read, Wallet, Health, Family, Business,
Civic, and Learn. Each has its own room with live metrics, tasks, real
on-device data, and in/out data flows. Every finished scan writes flow proof
between sub-projects, stored locally and included in the JSON backup. Real
cross effects: receipt items tick matching Family shopping and Business
stock-up checklists, Business receivables enter the Wallet money view,
receipt prices estimate Business restocking costs, bills become Wallet
obligations plus Family reminders, medicine reminders are tagged per family
member, homework flows to Family and Wallet, and document deadlines reach
Wallet and Family. An Ecosystem Priority Plan scores every action 0–100
with open reasons, and combined insights conclude across sub-projects.

## Features

- One-tap automatic flow: detect → explain → read aloud → record follow-up
- Expense records with categories, charts, budget, unusual-price flags, CSV
- Reminders and checklists with deadlines, per family member
- Content search across history, records, reminders, schedule, debt ledger
- Settings: light/dark/system theme, large text, high contrast, reduced
  motion, voice speed, family nicknames, JSON backup/restore, data wipe
- Photo quality check on device (dark / glare / blurry) before reading
- Honest limits: unreadable fields are marked, never made up; medicine
  reminders require a dose confirmation first

## Audits

Playwright audits in the repo root: `audit_shots.py` (screens/overflow),
`audit_eco.py` (ecosystem flows and priority plan), `audit_items.py`
(per-item animation + icon stroke-draw), `audit_smooth34.py` (moving-detail
smoothness, deterministic seek), `audit_functions.py` (73 functional checks
across every page and the ecosystem).
