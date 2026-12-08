# Open-source references / 开源参考记录

This file records every time a public open-source project, sample, or algorithm
actually influenced a thewyj implementation, as required by the project rules.

Rules we follow:

1. Reading source, READMEs, issues, tests and architecture is always allowed.
2. We prefer to re-implement ideas against the existing thewyj architecture.
3. Whole files or modules must never be copied verbatim.
4. GPL / AGPL / SSPL and unclear licences are concept-only references; their
   code must not enter thewyj.
5. Apache-2.0 / MIT / BSD material may be reused only with the required
   attribution / NOTICE entries, recorded below.
6. References must never break existing thewyj APIs, data models, membership or
   Task 1–20 compatibility.

## Entry template

```
### <project name>
- Repository: <url>
- Commit / tag / version: <revision>
- Licence: <spdx or "unclear">
- Component / files consulted: <paths or APIs>
- Ideas used: <design concepts, state machines, algorithms, test approaches>
- thewyj implementation: <where we implemented it independently>
- Source code reused: yes/no (if yes: attribution/NOTICE handling)
```

## Entries

### Task 21 final closure (notification archive, payment recognition, corrections)

No external project source code was consulted or reused for this work. The
implementation was derived from the existing thewyj code, Android platform
documentation semantics (`NotificationListenerService`, `AccessibilityService`,
`SmsReceiver`, `Room`, `WorkManager`) and the Cloudflare Workers/D1/R2 runtime
behaviour observed in this repository. The Android and Cloudflare APIs used are
platform interfaces, not third-party source.

Therefore no attribution or NOTICE obligations were added for this release.
Future entries will be appended here whenever a real reference is used.

### Phase 6: File transfer UX & queue refactoring (2026-11)

- Projects consulted:
  - LocalSend (`https://github.com/localsend/localsend`, `Apache-2.0`, `app/lib/pages/send_page.dart`, `progress_page.dart`, `receive_page.dart`): sender vs recipient separation, per-file status actions, live byte/ETA breakdown without full-table jitter.
  - PairDrop (`https://github.com/schlagmichdoch/PairDrop`, `GPL-3.0`, live demo at `https://pairdrop.net/` & `public/scripts/ui.js`): **concept-only reference** (no GPL code enters thewyj); concise drop-ready landing and non-blocking verification dialog flow.
  - Uppy (`https://github.com/transloadit/uppy`, `MIT`, `@uppy/status-bar/src/StatusBarUI.tsx`, `@uppy/dashboard/src/components/FileItem/index.tsx`): explicit pre-processing / uploading / server-postprocessing (`confirming`) / complete pipeline distinctions.
  - FilePond (`https://github.com/pqina/filepond`, `MIT`, `src/js/app/view/item.js` & live demo at `https://pqina.nl/filepond/`): pre-queue validation without silent truncation, drop-state affordances, directory traversal.
- thewyj implementation: Independent vanilla HTML/CSS/ES module implementation across `index.html` (`#transferPage`, `#transferPasswordModal`), `js/transfer/app.js`, `design-system.css`, and `spatial-experience.css`.
- Source code reused: `no` (architecture and interaction patterns re-implemented independently; zero third-party source files copied).

### Task 34 UI/UX Hotfix: Notification & Message Center Master-Detail Redesign (2026-12)

- Design guidelines & projects consulted (in browser):
  - Apple Human Interface Guidelines (`https://developer.apple.com/design/human-interface-guidelines/split-views`, `lists-and-tables`, `sheets`): ~1/3–2/3 split proportions, persistent master-list selection highlight orthogonal to unread status, compact row text, mobile stacked push navigation.
  - Samsung One UI (`https://developer.samsung.com/one-ui`): viewing vs. interaction area hierarchy, `<= 3` header actions, 42%/58% tablet split, mobile bottom sheet ergonomics.
  - shadcn/ui Mail (`https://v3.shadcn.com/examples/mail`, `MIT`): independent scrollable master-detail panes, sticky headers, segmented `All | Unread` filter, subtle muted active fill vs. solid unread dot.
  - Novu Inbox (`https://docs.novu.co/platform/inbox`, `https://inbox.novu.co`, `MIT`): `100/140/200ms` snappy motion scale with `cubic-bezier(0.16, 1, 0.3, 1)`, row dismiss height-collapse, calm ghost-row empty states.
  - Linear Inbox (`https://linear.app/docs/inbox`): compact 2-line scannable row density, `J/K`/`↑/↓` keyboard triage, clean reading pane without nested boxes.
  - GitHub Primer (`https://primer.style/product/components/page-layout/`, `MIT`): full-height locked container with independent scroll regions.
- thewyj implementation: Independent vanilla JS/CSS/API implementation across `js/account/security-center.js`, `js/core/motion.js`, `product-ui.css`, `index.html`, `functions/_lib/task27-api.mjs`, and `functions/_lib/task27-notifications.mjs`.
- Source code reused: `no` (zero third-party source files copied).

### Task 35 Unified Business Search & Command Palette (2026-12)

- Design guidelines & projects consulted (in browser):
  - Apple Human Interface Guidelines (`https://developer.apple.com/design/human-interface-guidelines/` / Spotlight & Search patterns): instant top-tier match grouping, clear scope tokens, escape-to-cancel hierarchy.
  - Raycast (`https://manual.raycast.com/`): upper-third floating command palette geometry, subtle footer keycap legend (`↑↓`, `↵`, `Tab`, `Esc`), quick scope prefix tokens, rapid 0ms local action switching.
  - Linear Command Menu (`Ctrl+K` / `Cmd+K` patterns): compact 3-slot result rows (module icon, primary title + `<mark>` highlight + category badge, right-aligned context/timestamp), interruptible list transitions.
  - shadcn/ui Command / `cmdk` (`https://v3.shadcn.com/docs/components/command`, `MIT`): keyboard `ArrowUp`/`ArrowDown`/`Home`/`End`/`Enter` active-descendant roving selection, accessible combobox/listbox semantics, clean empty/loading states.
  - GitHub Command Palette & Cloudflare Docs Search (`https://docs.github.com`, `https://developers.cloudflare.com`): `f` / scoped prefix chips (`Backspace` pop), single-flight `AbortController` query cancellation, category pill filters alongside lightweight relevance sorting.
- thewyj implementation: Independent vanilla JS/CSS/Workers D1 implementation across `js/core/unified-search.js`, `functions/_lib/task35-search.mjs`, `functions/_lib/task35-search-api.mjs`, `functions/api/[[path]].js`, `app.js`, `js/finance/app.js`, `js/finance/candidates.js`, `js/account/security-center.js`, `index.html`, `spatial-experience.css`, and `sw.js`.
- Source code reused: `no` (architecture and interaction patterns re-implemented independently; zero third-party source files copied).

### Task 36 Cross-Device Cloud Clipboard (2026-12)

- Design guidelines & projects consulted (browser research screenshots in `docs/task36/references/`):
  - Apple Universal Clipboard & HIG Motion (`https://support.apple.com/en-gb/102430`, `https://developer.apple.com/design/human-interface-guidelines/motion`): foreground consent-driven cross-device handoff, clear device attribution, restrained physical transitions honoring reduced motion.
  - Samsung One UI / Samsung Flow (`https://www.samsung.com/us/support/answer/ANS10001417/`): device-aware action sheets, clear confirmation state before sharing content across devices, touch-friendly Android mobile ergonomics.
  - Raycast Clipboard History (`https://manual.raycast.com/clipboard-history`, `https://www.raycast.com/core-features/clipboard-history`): master-detail split layout, rapid filter bar + keyboard navigation, pinned/favorites retention contrast, compact metadata strip in detail pane.
  - Windows Clipboard History (`https://support.microsoft.com/en-us/windows/apps/using-the-clipboard`): explicit Pin vs. Clear Unpinned history semantics, honest user-initiated paste & text/image format support.
  - Linear Inbox & Outlook Web (`https://linear.app/docs/inbox`, `https://outlook.live.com/mail/`): compact date-grouped timeline rows, independent dual-pane scrolling, mobile list-to-detail push workflow.
  - LocalSend (`https://localsend.org/`, `Apache-2.0`) & KDE Connect (`https://kdeconnect.kde.org/`, `GPL`): explicit peer device trust/toggle matrix, intentional user share flows (`ACTION_SEND` / `ACTION_SEND_MULTIPLE`), honest transfer/delivery acknowledgment without claiming OS clipboard write when blocked.
- thewyj implementation: Independent vanilla JS/CSS/Workers D1/R2 + Kotlin/Jetpack Compose implementation across `cloudflare/migrations/0052_task36_cloud_clipboard.sql`, `functions/_lib/task36-clipboard-*.mjs`, `js/clipboard/app.js`, `js/core/unified-search.js`, `app.js`, `index.html`, `spatial-experience.css`, `android/app/src/main/java/uk/thewyj/app/task36/*`, and `android/app/src/main/java/uk/thewyj/app/ui/CloudClipboardScreen.kt`.
- Source code reused: `no` (architecture, UX flows, and protocols re-implemented independently; zero third-party or GPL/Apache source files copied).

