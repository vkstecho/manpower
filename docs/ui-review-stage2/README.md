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

A separate baseline issue surfaced when the current employee was absent from the roster. Handover calls an undefined _currentEmpForSession fallback in that state. The four linked-record checks do not cover that path, and the expected behavior for an unlinked account remains open.
