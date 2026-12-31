# Realtime Database download investigation

## Evidence and limits

- Commit `f0915d8` (26 November 2026, 18:30 IST) changed scoped roster subscriptions to periodic `readRosterData` calls. The exported historical daily download series rises on 26 November; this timing is evidence, not path-level attribution. The historical CSV did not identify the project.
- Production frontend r56 still asks for broad employee, schedule, leave, override, and other roster branches every 15 seconds while visible. Batching combines the calls, but does not turn a broad read into an incremental read. The client discards duplicate responses only after transfer. A visible session has up to 240 timer ticks per hour, plus open/resume/explicit reads; this is not a server request count or a charge estimate. Hidden sessions already skip the timer work.
- `node --test tests/cost/roster-poll-traffic.test.cjs` reproduces repeated broad schedule reads with unchanged synthetic data and confirms the hidden behavior.

## Candidate and remaining exposure

- Start with scoped server reads for known records and explicit months, plus stopping the approval listener on its terminal state. Preserve existing canonical root requests, permissions, offline/history and reminder behavior. An old server can return the same projected values but may still read the whole branch internally. The frontend preview by itself is not evidence of consumption savings.
- Before deploying the separate callable candidate, compare exact live forward and reverse plans for the two existing Gen1 `readRosterData` endpoints against deployed configuration/IAM. Verify authenticated emulator parity, including history aliases, no managerUid index, and old clients. No scheduler, Rules, payments, projection migration or production config should be changed as part of this candidate.
- To remove repeat *unchanged* large reads without stale shifts or undoing scope checks, first validate which nodes account for download bytes. A server-side change marker must cover every authorized writer (including old clients, imports, deletion and restores) and recheck access before acknowledging a cache. Fall back to canonical reads for unverified paths. Do not unset live polling solely because the browser received the same value last time.

## Measurement

- [Realtime Database profiler](https://firebase.google.com/docs/database/usage/profile): in the authorized Windows Firebase CLI, capture a bounded aggregate-only sample of the production instance, first during normal active use and again in a quiet window. Compare the highest downloaded paths and counts; use aggregate output, not raw logs containing user metadata. Check broad roster paths and reminder activity separately. No extra periodic collector or database write is required.
- [Billing](https://firebase.google.com/docs/database/usage/billing): profiler application payload is not billable bandwidth. Compare Cloud Billing actuals for the same project and SKU plus Realtime Database sent bytes, with seven complete Pacific reporting days before and after rollout. Separate the Realtime Database download SKU from Cloud Functions. Use matching weekdays and note materially different activity. Until a read-only billing session or fresh export is available, no current total or savings is verified.

## r66 reconciliation (2026-12-26 IST)

Candidate based on production r65, not a merge of the old UI branch. Six selected cost commits replayed; canonical month updates retain ID rows (including explicit blanks), invalidate stale months, preserve sparse backups, reject malformed reads, and dispose terminal approval watches. In-flight month reads cannot overwrite a changed roster session. The 15-second timer and immediate foreground refresh remain unchanged. This is a first-stage read optimization, not a claim to eliminate repeat broad reads.

Validation: 10/10 cost tests (including authenticated Manager/Member exact reads with stubbed regional HTTP endpoints backed by local Auth/RTDB emulators) plus one regional authorization/history scenario; 12/12 focused browser checks and 50/50 app regressions (r65 time entry, offline, Schedule, export, startup). Known headless notification display limitation excluded; it failed identically on prior r62/r65. No live data, Rules, Functions or billing settings modified.

Backend review archive SHA-256: f16bf02a24324620352ba716e1a119968ff56934ec529b5fa4a3018f81ffd50c (still requires match to current deployed sources/settings). Cloud Firebase Console currently returns “An error occurred while loading the Terms of Service acceptance status” with the account signed in; no current charge or live metric confirmed. The two-region read-only inventory, forward/rollback comparison and before/after measurements remain the production gate. Do not merge r66 independently of that gate.
