# ManPower UI review, stage 1

Baseline cc70e62cbd652044345f29e8ac53663630e9c15e (r49). The review worker uses r51 to leave the r50 cost candidate separate. Screenshots use the same synthetic Manager, English, light theme and 390 × 844 viewport. The tests load app.html in Chromium with external requests blocked.

| Screen | Implemented correction and source | Before / after | Regression coverage |
|---|---|---|---|
| Schedule | Larger navigation targets, focus and legend text, tabular dates in css/readability.css | [Before](before-schedule.png) / [After](after-schedule.png) | Year boundary and totals at 360 and 1280 px |
| My Shift | Shared themed download actions in js/session/app-session-home.js and css/readability.css | [Before](before-myshift.png) / [After](after-myshift.png) | Confirmed edits, concurrent saves, failed edit retention |
| Comp-Off | Keyboard-operable date choices, themed inputs, localized inline errors and focus in js/schedule/sched-shift-edit.js and css/readability.css | [Before](before-comp-off.png) / [After](after-comp-off.png) | Manager at 320 English/light, 390 Hindi/dark, 768 Hindi/light and 1280 English/dark. Both configured boundaries, blank, expired, same-day and future selections checked. Valid dates hand the correct reason and date to staging. |
| Minimum Manpower Guide | Responsive six-step list, active step and labelled machine-name text input in js/schedule/app-schedule.js, js/core/app-core.js and css/readability.css | [Before](before-guide.png) / [After](after-guide.png) | Machine step, keyboard hints, adding a row, changing language and returning to edited data at 320 px |
| Leave Balance | Scrollable quota cards, localized balances and clearer values in js/session/app-session-settings-profile.js and css/readability.css | [Before](before-leave.png) / [After](after-leave.png) | Synthetic quota, keyboard scrolling and close action |
| Auto Builder | Responsive custom date filters and taller range buttons in js/schedule/app-sched-builder.js and css/readability.css | [Before](before-builder.png) / [After](after-builder.png) | Both date controls in bounds. Generated preview and apply remain pending. |

Leave and Builder checks use 375 px English/light, 430 px Hindi/dark, 412 px Hindi/light and 844 × 390 English/dark landscape.

| Other screens | Status | Images | Verification |
|---|---|---|---|
| Login, startup, registration, dashboard, Team, Handover, Reports, Diary, Excel, notifications, Settings, subscription and Admin | Further visual review and any corrections pending | Pending | Prior r49 coverage applies only to its tested cases |

Physical keyboard and screen reader behavior, installed mobile PWA, live saves, remote updates, Member, Independent and Admin role acceptance remain open for this stage. This draft does not establish application-wide WCAG compliance.
