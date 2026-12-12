# Stage 2 review

Base is the r51 main merge 241ba38890d974e6bf1c8254d3796338f58fca79. The r52 worker and shell use a separate cache. All browser evidence is from local app.html in Chromium with external requests blocked. Screenshot pairs show a synthetic Manager at 390 × 844 in English and light mode.

| Screen | Correction / source | Evidence | Functional check |
|---|---|---|---|
| Dashboard | Readable summary captions and counts in css/readability.css | [Before](before-home.png) / [After](after-home.png) | Heading size and viewport fit. |
| Team | Native filter buttons, pressed state and keyboard focus after rerender in team.html and js/team/app-team.js | [Before](before-team.png) / [After](after-team.png) | Keyboard activation on regenerated filters. |
| Reports | Filter wrapping and tap targets in css/readability.css | [Before](before-reports.png) / [After](after-reports.png) | Keyboard-selected warning filter and mobile target size. |
| Work Diary | Taller toolbar actions and editor scroll margin in css/readability.css | [Before](before-diary.png) / [After](after-diary.png) | Day-navigation target and drawing controls. |
| Shift Handover | Associated textarea and photo labels, themed submit button in js/team/app-team-ops-layer.js | [Before](before-handover.png) / [After](after-handover.png) | Typed a synthetic handover for a linked employee. Submission and delivery excluded. |
| Account settings | Neutral Logout, distinct destructive action and localized labels in js/session/app-session-settings-security.js | [Before](before-profile.png) / [After](after-profile.png) | Both actions visible with distinct styles in all four role fixtures. |
| Subscriptions | Legible plan, date and status text in css/readability.css | [Before](before-subscription.png) / [After](after-subscription.png) | Existing synthetic monthly/annual billing and navigation cases. |
| Notifications | Larger setting labels in css/readability.css | [Before](before-notifications.png) / [After](after-notifications.png) | Detail opt-in, account-scoped preference storage and unchanged reminder selection. |
| Excel preview | Focusable validation list and text-labelled failed rows in js/team/roster-excel.js and css/readability.css | [Before](before-excel.png) / [After](after-excel.png) | Downloaded and reopened synthetic workbook, preview validation enabled confirmation. Import excluded. |
| Auto Builder | Localized generated-grid filter and sequence labels in js/schedule/app-sched-builder.js | [Before](before-generated.png) / [After](after-generated.png) | Clicked Auto Generate for January 2027, checked Sunday off and a populated working day. Synthetic write counter stayed zero. Save excluded. |

## Coverage

Dashboard, Team, Reports and Diary controls were checked at 320 px English/light, 390 px Hindi/dark, 768 px Hindi/light and 1280 px English/dark. Profile and Handover fixtures used Manager at 320 px English/light, Member at 390 px Hindi/dark, Independent (member with individual flag) at 768 px English/dark and Admin at 1280 px Hindi/light. All four included a synthetic employee record. The generated preview was checked at 360 px Hindi and 1280 px English. These matrices sample the combinations for each screen.

The login and registration checks covered the landing link, delayed startup, OTP field name, autocomplete, localized title, registration contrast and business employee ID display. Real OTP delivery, real-device keyboards, screen readers, installed mobile PWA and live saves remain unverified. The offline case exercises browser worker upgrade from r51.

The final Handover update removes the missing employee fallback. A missing roster link opens localized recovery controls. Retrying after the matching employee arrives opens the form, and losing the link before submit blocks the write. Admin profile actions and Comp-Off reason buttons received additional Hindi copy. The OTP resend control now has a 44 px minimum height. [Recovery dialog](final-handover-unlinked-hi.png) · [Admin profile](final-admin-hi.png)

## Release coverage against the 27 requested areas

For source files and paired images see the tables above and the [Stage 1 tracker](../ui-review-stage1/README.md). Entries describe the checks actually made. Physical device and assistive technology acceptance remain open.

| Area | Release evidence or remaining limit |
|---|---|
| 1 Typography | Shared type scale and script fallbacks on audited views. Schedule alignment tested at native browser zoom. No all-string clipping certification. |
| 2 Contrast | Synthetic registration input and roster badge contrast tests, plus paired theme checks. No blanket WCAG claim. |
| 3 Brand | Orange/navy actions retained, Handover primary action and account actions distinguished. |
| 4 Buttons | Native Team filters, roster and diary targets, focused controls, and timed OTP resend. |
| 5 Cards and spacing | Dashboard summaries, Leave Balance and subscription hierarchy checked on mobile. |
| 6 Inputs | Machine name and numbers use distinct keyboard hints. Handover label association and Comp-Off error focus checked. |
| 7 Dialogs | Leave Balance scroll, OTP dialog and removal confirmation, Handover close/retry, Guide navigation. Physical keyboard overlap unverified. |
| 8 Navigation | Mobile, tablet, desktop, landscape Leave filters and r51 worker upgrade. Physical safe-area behavior unverified. |
| 9 Login and OTP | Synthetic request, provider failure, retry, resend, language switching and authenticated-session fixtures through app.html. No real SMS. |
| 10 Startup | Delayed restoration keeps loader visible. Offline reload recovers the cached shell. |
| 11 Registration | Contrast and missing business ID regression. Registration failure tests reject unapproved Manager identities. Live registration excluded. |
| 12 Dashboard | Caption scale and number alignment in a synthetic Manager dashboard. |
| 13 My Shift | Immediate edits, serialized saves, failed edits and localized download controls. |
| 14 Schedule | Frozen edges, aligned totals, year boundaries, zoom and display codes. Synthetic authorized single-day save. |
| 15 Employee and Team | Keyboard activation and focus retention after filter regeneration. Destructive actions excluded from live testing. |
| 16 Handover | All four linked-role fixtures, missing link and mid-form unlink, bilingual retry and zero-write checks. No delivery or live save. |
| 17 Leave | Localized balance cards, scrolling and filter controls. |
| 18 Comp-Off | 31- and 14-day boundaries, same-day, future, blank, reason retention and valid staging. |
| 19 Reports | Keyboard-selected report filters and phone viewport bounds. Live historical export excluded. |
| 20 Diary | Drawing focus and viewport recovery, usable toolbar, and actual unsaved IndexedDB draft restored after worker upgrade. |
| 21 Guide | Six steps, text keyboard hint, add-row and language/navigation edit retention. |
| 22 Auto Builder | Generated January fixture at phone and desktop widths, working day and Sunday off, zero writes. |
| 23 Import/export | Synthetic Excel template download, upload, preview and validation. Confirming a real import excluded. |
| 24 Notifications | Detail preference, reminder choices and worker display, using synthetic data. |
| 25 Settings | Role-sensitive profile actions, neutral Logout and destructive Delete Account. Actual deletion excluded. |
| 26 Subscription | Structured base/effective limits, purchase expiry and manual plans. No commercial mutation. |
| 27 Admin | Permissions fixtures, approved Manager account UID selection, rejection visibility, and localized profile actions. |

The same-origin worker upgrade exercised the r51 and r52 service workers in sequence. An edited Work Diary entry persisted in IndexedDB across activation, r51 cache removal and offline reload of app.html. This does not exercise a live Firebase synchronization.
