## Observation: `npm run test:e2e` fails at browser launch when the cache lacks the pinned build

- **Context**: no-valid-start-error T0, first `test:e2e` run on base `ea5aa11fd`.
- **Finding**: every spec failed in 0 ms with `browserType.launch: Executable doesn't exist at
  ~/Library/Caches/ms-playwright/chromium_headless_shell-1259/...`. Playwright 1.66.0 wants build 1259;
  the cache held 1194-1255 only. `npx playwright install chromium` (writes the tool cache only) fixed it:
  33 passed. No repo change was involved.
- **Impact**: a 0 ms e2e failure naming `Executable doesn't exist` is the browser cache, not a regression;
  install, then rerun before diagnosing.
- **Confidence**: High
