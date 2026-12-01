# ManPower v6.31 r32 ? Deployment Status

**Status: PREPARED; awaiting the owner's one consolidated frontend production approval. No r32 production changes have been made.**

## Verified baseline

- Live production version: 6.30.
- Live manifest identity, start URL, and scope: /, /app.html, /.
- Live manifest icon URLs: /assets/icon-192.png, /assets/icon-512.png, /assets/icon-maskable-192.png, and /assets/icon-maskable-512.png. Each returned HTTP 200 and matched its approved local PNG by SHA256.
- GitHub production branch: main; current remote commit read as 1d2cd8513086e608a2ce1973fc5613853fb4c2c8 (v6.30 r31 launch screenshots).
- Production domain: https://manpower.vkstech.com/. Hosting: Vercel, connected to the GitHub repository per the existing production configuration. Publishing the approved main commit is expected to trigger the existing Vercel production deployment.

## Proposed production change

- Publish the reviewed frontend-only r32 commit to vkstecho/manpower main and allow its existing Vercel production integration to deploy it.
- No Firebase Functions, Realtime Database Rules/indexes, Scheduler jobs, Firebase project settings, or backend resources are in scope.
- No customer records, account data, subscription/payment data, push registrations, or reminder configuration are changed.
- No live reminder or payment settings are changed.

After approval, verify the Vercel deployment, live VERSION, service worker revision/cache, manifest and icon responses, HTTPS, and the affected responsive screens. Preserve 1d2cd8513086e608a2ce1973fc5613853fb4c2c8 for rollback. Roll back by redeploying the prior Vercel deployment or reverting the r32 commit; do not reset customer data or Firebase state.

## Android follow-up

A physical-device check is still needed to confirm when Android refreshes the installed WebAPK launcher icon from the updated manifest. Android/browser-controlled splash presentation is distinct from the app-owned loading screen. The local PWA update simulation preserved site storage and the integrity cache without a reinstall.
