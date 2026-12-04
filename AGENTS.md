# ManPower development and deployment

- Use this cloud environment for frontend development, synthetic testing, and GitHub integration for `vkstecho/manpower`. Vercel hosts the frontend and `metpowervks` is the production Firebase project.
- Perform routine development and non-destructive testing independently on a separate development branch. Preserve application behavior and customer data.
- Obtain explicit owner approval before merging or pushing production `main`, or changing production credentials, payment settings, subscriptions, or security permissions.
- Deploy Firebase Functions, Realtime Database Rules, and Storage Rules separately from an authorized Windows PowerShell workspace. Keep cloud validation on the local demo project.
- Keep frontend and backend version and provenance records separate. Report changed files, tests, unresolved issues, and deployment dependencies after each development task. Report production status only when verified.
- Exclude credentials, private keys, customer exports, and local Firebase configuration from GitHub and release archives.
