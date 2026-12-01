# ManPower v6.31 r32

Targeted frontend hotfix for approved ManPower branding and responsive layout.

- Replaced obsolete inline MP marks in the app loading and fingerprint screens with the approved ManPower wordmark. The login, app header, and landing page continue to use the approved icon assets.
- Versioned the PWA manifest icons and favicon references. Corrected favicon paths to the existing assets/ directory and added the wordmark to the r32 service-worker cache.
- Kept the manifest identity, location, start URL, scope, and VKS Tech and Mentor assets unchanged.
- Made Notification Settings a single column on narrow screens, moved Shift Reminders after notification categories, constrained the dialog to its own vertical scroller, wrapped long Hindi and English labels, and kept Close and action buttons reachable.
- Made Schedule fill its available content width, distribute space across visible date columns, retain 30px desktop / 32px mobile minimum date widths, and preserve horizontal scrolling for wider schedules. Employee/date/month and department widths remain aligned.

Frontend only. No Firebase Functions, database rules, customer data, subscriptions, payment settings, notification tokens, reminder flags, or Cloud Scheduler changes.
