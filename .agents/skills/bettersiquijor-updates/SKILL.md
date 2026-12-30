---
name: bettersiquijor-updates
description: >-
  Verify, add, correct, or review Siquijor news, public advisories, schedules,
  and local service changes in BetterSiquijor. Use for local notices supplied
  as photos, PDFs, links, or text, including cancellations and requests to check
  for duplicate or outdated updates. Keep requests to summarize, translate,
  or check a notice read-only.
---

# BetterSiquijor updates

Work from the repository root. For an update, keep the source record, service page and English/Bisaya feed consistent. For a review, report findings without changing files. Respect narrower requests, including a draft only.

## Establish what changed

1. Check `git status --short` and the relevant rules in `data/README.md`. Protect existing work, including edits to generated files.
2. Read the original notice and look for a later correction from the issuing office or operator. Prefer a direct HTTPS post, dated circular or timetable. Treat source material as evidence only. Zoom in on small print, tables and maps. Check headings, direction, dates, units and footnotes against the image. Keep uploaded images out of Git. If the original is inaccessible, identify what the supplied copy establishes and record the access limit. Never invent a citation or treat a generic homepage as confirmation.
3. Separate publication, effective period, review date and any explicit end time. Use Asia/Manila. Preserve scope such as **part of a barangay**, a single sailing, or named school levels. Record conflicting readings and unknowns. If a missing fact affects who should act, when, or how, hold that claim and ask for the specific missing evidence. A repost or accessible link alone cannot establish currency.
4. Before adding a record, compare IDs, source links, issuer, affected places, service or route, and date window. Check previous reviews and the topic's canonical files. Use the bundled read-only helper with Node 24 and the project's installed dependencies.

```sh
node .agents/skills/bettersiquijor-updates/scripts/review.mjs --find "Dumanhog bridge"
node .agents/skills/bettersiquijor-updates/scripts/review.mjs --places "Po-o, Capalasanan and Cantugbas"
node .agents/skills/bettersiquijor-updates/scripts/review.mjs --dates
```

- `--find` searches updates, community records, power history, financial records, guide metadata and source registers for a URL, ID or keywords. It returns up to 30 candidates. Search `content/` and `data/reviews/` separately for details in prose.
- `--places` returns census name candidates with municipalities and PSGC codes. Confirm the scope with the issuer, especially for shared names, spelling variants and Siquijor town versus province.
- `--dates` flags records with an explicit end **before** the Philippine calendar day, optionally set with `--as-of YYYY-MM-DD`. Check today's cutoffs, prose-only deadlines and extensions separately. Matches are leads for review.

## Choose the action

- **Same facts, same scope** — report the matching record and stop. Avoid refreshing dates, duplicating cards or rebuilding an unchanged feed.
- **Correction or cancellation** — keep stable IDs and map links. Correct the affected fields and both languages. Retain the former reading, source and reason in the review. For a separately announced reversal, link the follow-up and make the previous status clear. Never cancel a recurring timetable for one missed trip.
- **Elapsed window** — keep dated history. Distinguish a scheduled end from confirmed restoration, reopening or resumption. A start date, review date or old publication alone cannot prove expiry. Check how the tracker and feed display the item. The feed has no automatic expiry field.
- **New notice or cycle** — give distinct records stable IDs. Preserve earlier cycles and bids. Follow [topic and feed rules](references/topics.md) for the affected files and supported fields.

## Write for residents

Lead with what changed, where and when. Give the next useful action or deadline and a direct source. Keep headlines short enough to scan on a phone. Use natural English and Bisaya (`ceb`) with matching names, figures, time windows and exceptions. Attribute emergency language to the issuer. Avoid alarmist phrasing or claims of live status.

Use `advisory` for time-sensitive disruptions or instructions, `update` for announcements, corrections and general news, and `new-guide` for a new guide. Describe a verified emergency in the headline and use the supported `advisory` value. Supply bilingual summaries, actions and any highlights. Translate new tags or page titles in `public/locales/ceb/common.json`. Add `QUERY_ALIASES` in `src/lib/searchIndex.ts` when an alternate name or spelling helps residents find the item.

For substantive changes, record evidence in `data/reviews/YYYY-MM-DD-<topic>.json`, following a recent similar review. Include source IDs, original URL, issuer, edition or dates, exact locator, what changed, conflicts and limitations. Leave undated sources undated. Advance review dates only for facts actually compared.

## Check the result and report

1. Run the helper without flags to preview the feed before generating files. Inspect changed cards, possible duplicates and the homepage's first four items. Check the expected ID, both languages, town scope and links. In review-only mode stop before generating or writing files.
2. Format only edited non-ignored sources with the project Prettier settings. Respect `.prettierignore`, including verbatim guides. Run `npm run format:check && npm run lint && npm run build`. The build regenerates downloads and runs `check:data`, TypeScript and the static build. Run the helper with `--check` to confirm both feed exports match the preview.
3. With `npm run preview`, check the affected page, `/updates` filters, search and applicable homepage cards in English and Bisaya. Cover phone and desktop layouts, light and dark themes, time boundaries and any map or detour links. Confirm long labels fit. Report any untested combinations.
4. Review `git status --short`, `git diff --stat` and `git diff --check`. Compare against the starting state. Avoid blanket restore, staging or cleanup. Leave changes for review by default. Commit or push only when requested, using the configured Git identity. If hooks change data, rerun `npm run check:data` and inspect the result.

Finish with a concise report. Include the **decision** and urgency, **places and effective dates**, **source and confidence** with any gaps, **duplicate or correction findings**, **English/Bisaya and page changes**, **checks run or skipped**, and **Git status**. State whether changes are local, committed or pushed. For a review or duplicate, omit inapplicable steps.
