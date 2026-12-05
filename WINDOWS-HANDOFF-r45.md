# ManPower v6.39 r45 Windows frontend handoff

The package-level PROVENANCE.txt records the integration commit for this r45 candidate. Close all r44 or earlier tabs and installed windows before reconnecting shared devices. Older running code can still own an online listener. On r45, unowned legacy queue entries are archived locally and never submitted. A Manager can verify the current roster and explicitly re-enter a confirmed change through the regular schedule editor. Use synthetic legacy entries to check migration, repeated reconnect, account/company switch, and server readback of a single selected date. The production-format cache is manpower-v639-r45.

## Verify and build

Use PowerShell 7, Node 22 or later, the locked Playwright dependencies, and a Chromium installation. Run from a new directory outside any production checkout. In a network-restricted workspace, provision Node, the npm tarball cache, Chromium, Firebase CLI, Java and the Windows-approved emulator runtimes before disconnecting.

```powershell
$ErrorActionPreference = 'Stop'
$zip = Get-Item .\ManPower-v6.39-r45-Complete-Frontend-Windows-Handoff.zip
Get-FileHash $zip.FullName -Algorithm SHA256   # Compare with the delivery message.
$src = Join-Path $PWD ('mp-r45-' + [guid]::NewGuid())
Expand-Archive $zip.FullName $src
Set-Location $src
$entries = @(Get-Content .\SOURCE-MANIFEST.sha256)
foreach ($line in $entries) {
  if ($line -notmatch '^([0-9a-f]{64})  (.+)$') { throw 'Invalid manifest line' }
  $expected = $Matches[1]
  $file = $Matches[2]
  if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $expected) { throw "Mismatch in $file" }
}
if (@(Get-ChildItem -Recurse -Force -File).Count -ne $entries.Count + 1) { throw 'Unexpected package contents' }
Get-Content .\PROVENANCE.txt
Push-Location tests\playwright
npm ci --ignore-scripts --no-audit --no-fund
if ($LASTEXITCODE) { throw 'Locked install failed. For an offline install use npm ci --offline with the provisioned cache.' }
npx --no-install playwright install chromium
if ($LASTEXITCODE) { throw 'Provision the matching Chromium browser or set MP_CHROMIUM_PATH to a local Chromium executable.' }
Pop-Location
$env:MP_FIREBASE_WEB_CONFIG = (@{
  apiKey='demo-key'; authDomain='localhost'; databaseURL='https://demo-manpower-612-default-rtdb.firebaseio.com'
  projectId='demo-manpower-612'; storageBucket='demo-manpower-612.invalid'
  messagingSenderId='100'; appId='1:100:web:demo'
} | ConvertTo-Json -Compress)
'MP_WEB_PUSH_VAPID_KEY','MP_APPCHECK_SITE_KEY','MP_CALLABLE_DEFAULT_REGION' | ForEach-Object { Remove-Item "Env:$_" -ErrorAction SilentlyContinue }
node scripts/build-frontend.cjs
if ($LASTEXITCODE) { throw 'Frontend build failed' }
```

The output is dist. The build copies a public-file allowlist. It excludes tests, these instructions, the emulator launcher and local Firebase overrides. The test launcher supplies emulator configuration in memory. Keep this demo build in the disposable workspace and use a fresh, independently configured build for any future approved release.

## Reproduce the existing regression suite

Smoke and reminder suites need the Windows-owned approved Rules snapshot and reminder modules. Assign their actual local paths. The Node checks use fixtures. Browser tests isolate or stub Firebase. A successful run does not establish authenticated backend compatibility.

```powershell
$env:MP_DATABASE_RULES = (Resolve-Path 'C:\ManPower-QA\approved\database.rules.json').Path
$env:MP_BACKEND_FUNCTIONS = (Resolve-Path 'C:\ManPower-QA\approved\functions').Path
node tests/run-utils-tests.js
node --test tests/launch-analytics.test.js
node --test tests/release-copy.test.cjs
node tests/smoke.js
node --test tests/reminders/shift-reminders.cjs
# In a separate terminal at the extracted root, serve the synthetic regression build.
py -3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

In the first terminal set `$env:MP_BASE_URL='http://127.0.0.1:4173'`, then run `Push-Location tests/playwright`, `npx --no-install playwright test` and `Pop-Location`. Check each exit code. The native zoom case requires full Chromium with its settings page. For a system browser set MP_CHROMIUM_PATH to its executable. Close the static server after the regression run.

## Start the isolated authenticated environment

1. Verify the separately supplied Admin-only backend ZIP against SHA-256 `f3e3db07091363ac14cef3b623db74a702046c501456604c3baaa6da15b98236`. Use the Windows-validated test workspace with its complete reconciled Functions inventory, synthetic seed, and captured Rules. This frontend ZIP supplies neither the candidate implementation nor production data. Confirm both regions and the existing sibling functions before collecting end-to-end evidence.
2. Prepare four Firebase 10.12.0 browser SDK files while online. On first acquisition use the official pinned URLs. Transfer the files through the approved software channel if Windows cannot reach Google. Keep the SDK cache outside the frontend tree. Provision npm packages, browser and emulator binaries before isolating the VM.
3. Disconnect the disposable VM from external networks, or enforce OS-level outbound denial for the browser, Node workers, CLI and emulator processes while retaining loopback. Start with an empty Firebase CLI/Google credentials profile, no ADC, merchant credentials, push keys, webhook secrets or cloud tokens. Browser interception alone cannot constrain server-side Functions egress. Do not proceed with authenticated writes until server-side isolation is effective.
4. From the Windows backend test root, start the existing demo emulator configuration. Confirm Auth 9099, RTDB 9000, Functions 5001 and Hub 4400 bind to loopback. Do not start scheduled work. If the candidate initializes a Storage client, run its local Storage emulator and pass its loopback host to the Functions workers, or block that flow. The frontend launcher denies all Storage access. This checklist does not validate private-media uploads.
5. Seed only synthetic identities through the Windows fixture tooling. Include two distinct Admin browser sessions, a Manager, a linked Member, and an unrelated Manager. Match Auth UIDs to the proper identity and company records. The Manager's approved mobile profile needs role manager and accountUid equal to the Manager's Auth UID. Supply active employee rows, a synthetic manual payment/receipt and a closed collection flag. Record initial server revision, independent overrides, effective expiry, active-member count and manual payment status.
6. Start one launcher per role/session. Each uses a fresh browser context, blocks service workers, supplies only demo configuration, serves the built frontend virtually, allows Auth/RTDB and demo-project Functions on loopback, and fulfills only the four pinned SDK URLs from disk. Other remote requests, messaging SDK, analytics, push management and checkout/intent calls are blocked. Missing emulator services, SDK files, or wrong project stop startup. A tab in ordinary Chrome or a bare static server is insufficient for this procedure.

```powershell
# Before disconnecting
$env:MP_SDK_CACHE = Join-Path $env:TEMP 'mp-sdk-10.12.0'
New-Item -ItemType Directory -Force $env:MP_SDK_CACHE | Out-Null
'firebase-app.js','firebase-auth.js','firebase-database.js','firebase-functions.js' | ForEach-Object {
  Invoke-WebRequest "https://www.gstatic.com/firebasejs/10.12.0/$_" -OutFile (Join-Path $env:MP_SDK_CACHE $_)
}
# In the isolated backend terminal with the Windows-verified firebase.json and seed
$env:GCLOUD_PROJECT='demo-manpower-612'
firebase emulators:start --project demo-manpower-612 --only auth,database,functions
# In each isolated frontend terminal, at the extracted frontend root
$env:GCLOUD_PROJECT='demo-manpower-612'
$env:MP_SDK_CACHE=Join-Path $env:TEMP 'mp-sdk-10.12.0'
node tests/playwright/handoff/emulator-browser.cjs
```

If the local Functions fixture requires Storage, configure the local emulator first, set `FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199` in the backend terminal and include storage in --only. Leave the VM externally disconnected. Leave service-worker testing to the separate offline/cache regression. A fresh context and distinct loopback origin prevent production cache reuse.

## Authenticated acceptance run

Use the real application forms and real local callables. Use the local Auth emulator's displayed verification code for each synthetic phone. Confirm the signed-in UID/project matches the fixture and network requests go to local emulators. Record function name, region, role, expected outcome, revision and redacted readback. Do not record ID tokens, OTPs or browser state. Use ordinary sign-in for both Manager and Member. Record the pre-change profile and access state in each session.

| Operation | Evidence to collect |
|---|---|
| Admin row identity | In the authenticated Admin roster, a matching approved Manager shows the controls. A Member, revoked profile, profile without accountUid, and payment-only record do not. Inspect the callable payload and verify managerUid equals the synthetic Manager Auth UID. |
| Team Size alone | Increase the cap with an audit reason, then reduce it below the current roster size. Submit only seatLimit. Confirm one revision increase per change, matching override and unchanged validity. Existing members remain. |
| Valid Upto alone | Extend the India date, then shorten it to an expired test date. Submit only validTill. Verify the exact date, unchanged cap and the new revision. Test clearing each override independently using null. |
| Manager and Member | With both roles signed in, refresh/reopen the profile after each update. Allow the short entitlement cache to expire or reload. Compare the actual getMyCommercialEntitlement responses, plan, effective cap and dates. Verify linked Member access and an unrelated Manager's original values. Check Home/My Shift and a protected tab before and after expiry. |
| Roster cap and import | With active validity and one free seat, create a synthetic employee, then try a second addition and Excel import above the cap. Verify authoritative writeEmployee results, persisted roster and rejected rows. Test restore, transfer and membership paths against Windows' inventory. Record any path with missing backend enforcement. |
| Authorization | Try the real get/set callables in local Manager and Member sessions and after sign-out, using synthetic inputs only. For a direct negative check use the app's _fbCall helper in the isolated session. Expect denial for each unauthorized call and unchanged server data/audit. |
| Concurrency and retries | Open the same Manager and revision in two Admin sessions. Save in A, then submit the stale revision in B. Expect conflict, current readback and no success message in B. Retry after refresh. Use the Windows harness to repeat one request ID and check idempotency. |
| Errors and audit | Try a missing reason, invalid cap, and temporary local Functions outage. Check user-facing status. Restore emulator availability, re-read the row and inspect the emulator audit record. Match actor, target, single field, reason, revision and displayed value. |
| Manual payments | Use the existing local manual review/verification flow with a synthetic receipt. Confirm Admin entitlement edits also work with payment collection disabled. Compare payment status, ledger/audit and entitlement readbacks. Repeat review of the same receipt and verify no second activation. |
| Automatic payments | Verify PAYMENT_COLLECTION_ENABLED is false. A synthetic catalogue requesting automatic checkout must leave activation disabled. Verify no live payment link opens, no intent/webhook is sent and no unsolicited payment activation appears in the emulator database. |

Both Admin callables target asia-southeast1. The getter takes managerUid. The setter takes managerUid, expectedRevision, requestId, reason and changes with a single seatLimit or validTill field from this UI. A successful setter requires ok and an integer revision. A separate getter must match the updated revision and override value before the UI displays verification. Failed writes reconcile against the server. The existing getMyCommercialEntitlement and writeEmployee routes are region-configurable with us-central1 as the default; match the Windows inventory and include both regional clients in the local exercise. The accepted UI applies a short identity-scoped cache. It needs a refresh to observe changes in another session.

The Windows owner reports 20/20 Node 22.23.5 checks and 24/24 authenticated emulator assertions for the Admin-only candidate, plus 41/41 for the broader candidate. Combined authenticated browser results, live inventory reconciliation, seat enforcement across all membership paths and backend deployment readiness remain Windows responsibilities. Preserve the draft PR and wait for the resulting evidence.
