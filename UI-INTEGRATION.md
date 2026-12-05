# ManPower frontend UI branch

The baseline is production v6.38 r41, commit `e13c2ae6a888c627b6d1735005ff714cc92fb67a`. GitHub records a successful Production deployment for this SHA. This branch keeps application version 6.38 for comparison and uses service-worker revision r42 so browsers can replace cached assets.

## Changes and potential Windows overlaps

| Files | UI changes | Integration notes |
| --- | --- | --- |
| `app.html`, `index.html`, `manifest.json`, `sw.js` | Load and precache the readability stylesheet, refresh cache references, expose Manager registration errors as alerts. | These shared release files are the most likely conflicts. Retain the Windows changes and reconcile the final version and asset URLs together. |
| `css/readability.css` | Text scale with Devanagari fallbacks, visible focus, tabular figures, compact desktop header, navigation, cards, filters, form controls and roster styles. | Compare any Windows modal or button overrides in both themes. Sidebar buttons retain their translated native tooltips. |
| `js/schedule/app-schedule.js` | One-line localized month/year, shared grid widths across headers and rows, compact legend, readable coverage and shortage labels. | Changes target roster rendering. Review the same renderer if Windows edits it. |
| `js/session/app-session-settings.js` | Choose a legible foreground for solid hex shift colours when the configured text fails 4.5:1. | Keep the existing shift backgrounds and retain any independent settings changes. Named colours, gradients and translucent custom palettes need individual inspection. |
| `js/auth/app-login-device.js` | Label and show/hide controls for device passwords. | Changes are scoped to password presentation. Preserve any independent Windows authentication or account logic. |
| `js/commercial/launch-onboarding.js` | Completed steps, accessible progress and a three-step invitation in English and Hindi. | The commercial directory is shared with billing work. Integrate at the rendering-function level. |
| `tests/playwright/specs/layout.spec.js` | Five focused browser cases covering roster alignment, month boundaries, password visibility, registration rejection, checklist and invitation. | Keep both branches’ test cases. |
| `UI-INTEGRATION.md` | Frontend validation and Windows handoff. | Update release provenance after integration. |

The Windows working tree was unavailable for comparison. These are potential overlaps, not observed conflicts. No Functions, Rules, entitlement code, payment processing, Scheduler or FCM configuration files changed.

## Verification

- Playwright covers the existing flows and five new cases. The roster cases use 120 synthetic employees and a one-day January group after December. Checks cover date and employee cell alignment after scrolling, sticky positioning, month label containment and badge contrast.
- Six screens were checked at 360, 768 and 1280 CSS px in English and Hindi, in light and dark mode. All 72 observations fit the document width. The schedule itself can scroll horizontally.
- Automated Chromium text-contrast checks covered the login, Manager registration, device password, dashboard, onboarding and schedule screens in both themes. Automated assessment covers detectable text on those rendered states only.
- Chromium default browser zoom at 100%, 150% and 200% kept the Manager registration form within the viewport. Desktop dashboard header height decreased from 107 to 99 CSS px at 1280 px.
- The screenshot comparison uses identical synthetic roster data, the same date, and a 1280 × 850 Chromium viewport. The paired screenshots show English dark mode. Hindi and light mode were exercised separately.
- Utility, analytics, smoke and reminder regressions use fixtures or the archived approved inputs. Frontend build validation uses a synthetic demo configuration.
- The isolated capture intentionally blocked the external font request and service-worker registration. Chromium reported both. No uncaught application exception was recorded across the 72 screen observations. The existing cache/offline regression exercises a real local service worker. The Manager rejection case uses a synthetic failed callable and verifies a visible error and an enabled retry control.
- Live registration, authenticated provider telemetry, Safari/iOS rendering, physical devices, screen-reader testing and customer-specific palettes were outside these checks. Hosted provider warnings require a fresh trace from the affected session for attribution.

## Combined release

Use v6.39 and r42 if they remain available when the Windows changes are ready. Reconcile all cache keys and manifest URLs to the combined version, inspect the integrated changes against both branch heads, and repeat the frontend build and browser tests on the combined candidate. Confirm payment and Admin behaviour separately with the Windows owner.
