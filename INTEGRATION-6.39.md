# ManPower v6.39 r42 Preview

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
