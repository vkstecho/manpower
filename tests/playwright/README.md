# ManPower browser smoke tests

At the frontend root, run a local static server.

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

From `tests/playwright`, install the locked test dependencies and run the suite.

```sh
npm ci
npx playwright install chromium
MP_BASE_URL=http://127.0.0.1:4173 npm test
```

Set `MP_CHROMIUM_PATH` to an installed Chromium executable to use that browser build. Tests use synthetic data and cover the landing-to-login route, the schedule module and offline queue, year-boundary layout, modal focus and selection, Draw, and service worker cache recovery. The browser fixtures isolate app UI from live Firebase. Use the demo emulator tests for the actual backend and OTP APIs.
