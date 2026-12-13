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
