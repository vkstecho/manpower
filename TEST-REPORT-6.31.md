# ManPower v6.31 r32 ? Focused Test Report

## Browser matrix

Local Chrome was driven with Playwright 1.65.1 against the candidate frontend. Tests used synthetic fixture data and no production account writes.

- Notification Settings: 32 cases across 320, 360, 390, 412, 768, 1024, 1366, and 1920 CSS px; English and Hindi; light and dark themes.
- Schedule: 96 cases across the same viewport, language, and theme matrix; date ranges of 7, 21, and 36 days; synthetic rosters of 10, 30, and 100 employees.
- Both screens: zero horizontal document overflow; no measured clipping; zero schedule header/body alignment offset; zero table underfill; all tested department separators matched table width.

## Measurements

- Notification panel horizontal overflow: 0px in all 32 cases.
- Shift Reminders width: 100% of its panel in all cases.
- Close button visible after scrolling: 32/32 cases.
- Status text (Enabled, Not registered, Preferences Saved, Error): no clipping in the visual matrix.
- Send Test Notification stayed disabled while the synthetic device was unregistered.
- Schedule table underfill: 0px; maximum header/body offset: 0px; page overflow: 0px.
- Minimum measured date column: 30px. Minimum measured shift-button height: 44px.
- At 1920px, the Schedule tab matched the available main-content width with no right-side gap.
- Sticky employee column and date header stayed fixed through tested horizontal scroll in 96/96 Schedule cases.

## Branding and PWA

- All eight Hindi/English launch screenshots in the candidate match the supplied approved archive by SHA256.
- Loading, fingerprint, login, app-header, and landing-page logo elements loaded their expected r32 assets.
- Candidate manifest returned HTTP 200 for all four PNG icons at their declared 192x192 and 512x512 dimensions; the favicon also returned HTTP 200.
- Fresh PWA simulation activated service worker cache manpower-v631-r32.
- Existing r31 PWA simulation updated to r32, removed the old application cache, and preserved localStorage plus the mp-integrity cache.
- Live baseline check: production VERSION and service-worker source report v6.30. The four current production manifest icons returned HTTP 200 and their SHA256 hashes matched the approved local assets. Production manifest identity/start/scope remain /, /app.html, and /.

## Limits

The installed Android WebAPK launcher icon refresh is browser/platform controlled and was not tested on the owner's physical device. Confirm the launcher icon on the existing Android installation after production publication; do not clear app data or reinstall just to force an icon refresh. Synthetic browser checks do not replace that real-device confirmation.
