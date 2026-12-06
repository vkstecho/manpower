# ManPower v6.39 r44 Preview

The combined r44 frontend extends r43 commit `9792b7ef8ce1f5ce2f4af91b13a08cce36b65fb2`. It uses one table colgroup to align month spans, date headers, employee shifts, coverage counts and totals. The geometry tests check both boundaries and visual centering within one CSS pixel, including native Chromium zoom.

The updated Windows archive was 62,225 bytes with SHA-256 `dc3acc8a868e7dac08e07a76c8cb95b3334822b173e1862b232d23f37c2ea2da`. All nine manifest entries verified. Only approved Manager profiles with an accountUid can supply an entitlement action. The hierarchy verifies that the profile UID matches the roster Manager UID. Both entitlement callables route to asia-southeast1. The separate Payment Page intent has no frontend route override or UI entry point in r44. Automatic payment collection stays disabled.

Windows reports 41/41 isolated checks on Node 22.23.5 and authenticated Firebase Emulator checks against a production Rules snapshot. The browser harness used stubbed callables. Reconciliation and deployment of the candidate backend and combined authenticated browser verification remain pending. Earlier notes below describe the original r42 handoff.

## Original v6.39 r42 Preview

## Frontend provenance

Production baseline `e13c2ae6a888c627b6d1735005ff714cc92fb67a`. Accepted UI ancestor `7e09a90bcc3fb93e151bf44738b53942a627670f`. The Windows archive `ManPower-v6.38-Frontend-Handoff-RC-20261205-final.zip` matched SHA-256 `9b8e2051126376c80bb9779580621465904bb2f49a87b6b038844ce094bf892e`. All eight manifest entries verified, including six selected JavaScript files. The approved UI used r42 with version 6.38. The combined cache key is `manpower-v639-r42`.

## Integration decisions

- Ported only the callable routing changes from Windows Firebase initialization. The selected file also contained an older OTP fallback.
- Ported the Admin controls and kept the production protected profile-removal implementation and roster read failure handling. The selected file contained an older direct database deletion fallback. The Admin entitlement flow uses only authorized callable reads and writes.
- Team Size and Valid Upto submit separate single-field changes with an audit reason, revision and request ID. The frontend waits for a matching server readback before reporting a verified change. Failed writes refresh current values. An unavailable read presents an error and retry control.
- The Manager profile, access checks and roster UI consume server entitlement values. The roster import file already contained the Windows implementation. The established training tab behaviour is retained unless the server confirms an expired controlled override.
- Preserved the UI branch shell, schedule and onboarding changes, and updated version references. Existing Payment Page URLs and merchant settings are untouched. The new intent has a regional route only. Automatic payment collection remains disabled.
- No Git text conflicts arose between the accepted UI changes and the scoped Windows modules. All application changes are frontend only.

## Verification boundary

Cloud uses synthetic browser and Node tests. Admin tests cover English/Hindi, separate writes, denial, readback and unavailable services. Manager and plan tests exercise server-provided limits and expiry, plan switching and disabled automatic checkout. The browser suite also covers refresh/offline, login and registration UI, onboarding, theme, responsive schedule and calendar boundaries.

Windows reported 40/40 isolated backend tests on Node 24.14.1. The archive includes handoff notes and a source manifest. It does not include the individual backend test results or backend source. Windows still owns Node 22 and Firebase Emulator/Rules revalidation, authorization and enforcement verification, and backend release. Candidate dependencies include adminGetManagerEntitlement, adminSetManagerEntitlement and createPaymentPageIntent in asia-southeast1, Manager override resolution, seat enforcement, Payment Page billing and signed webhook handling. Authenticated end-to-end tests require a verified backend. Payment activation also requires merchant authorization and verification of the signed payload contract.
