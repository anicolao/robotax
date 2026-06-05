# E2E Testing Guide

This project uses [Playwright](https://playwright.dev/) for end-to-end testing. E2E tests are the primary source of truth for browser behavior and visual correctness.

## 1. The Philosophy: "Zero-Pixel Tolerance"

We enforce a strict **Zero-Pixel Tolerance** policy for visual regression. Since visual state is the primary feedback mechanism for the user, any deviation is considered a bug.

- **Software Rendering**: We use software rendering with browser launch flags to keep snapshots consistent across CI and local environments.
- **Determinism**: Tests must be deterministic. Random seeds, dates, local storage, and imported fixtures should be fixed.

## 2. Test Structure

All E2E tests live in `tests/e2e/`. Each test case gets its own directory.

```text
tests/e2e/
├── helpers/                         # Shared utilities
├── 001-workbench-shell/             # Scenario directory
│   ├── 001-workbench-shell.spec.ts   # Main test file
│   ├── README.md                    # Generated verification doc
│   └── screenshots/                 # Committed baseline images
```

## 3. The Unified Step Pattern

To prevent synchronization errors between documentation and screenshots, use the unified step API. Do not manually manage screenshot filenames or counters.

### The `TestStepHelper`

`TestStepHelper` combines documentation, verification, and screenshot capture into a single atomic operation: `step()`.

```ts
import { expect, test } from '@playwright/test';
import { TestStepHelper } from '../helpers/test-step-helper';

test('US-001: User opens robotax', async ({ page }, testInfo) => {
	const tester = new TestStepHelper(page, testInfo);
	tester.setMetadata('Workbench Shell', 'Verify the initial robotax workbench screen.');

	await page.goto('/');
	await tester.step('initial-load', {
		description: 'Workbench shell is visible',
		verifications: [
			{ spec: 'Title is correct', check: async () => await expect(page).toHaveTitle('robotax') }
		],
		networkStatus: 'skip'
	});

	tester.generateDocs();
});
```

This automatically:

1. Generates numbered screenshots, such as `000-initial-load.png`.
2. Runs verifications.
3. Checks the screenshot against the committed baseline.
4. Generates a documentation markdown file for the test run.

## 4. Playwright Configuration

- **Browsers**: Tests run in Chromium by default.
- **Viewport**: Tests use a desktop form factor and full-page screenshots so complete tax-workbench pages are visible in baselines.
- **Flags**: We use flags like `--disable-gpu` and `--font-render-hinting=none` to keep rendering consistent.
- **Timeouts**: Prefer short assertion timeouts and real UI conditions.
- **Waits**: `waitForTimeout` and other arbitrary waits are not allowed. Wait on conditions such as `expect().toBeVisible()` or `waitForSelector()`.

## 5. Snapshot Updates

When an intentional UI change affects screenshots:

```sh
npm run test:e2e:update-snapshots
npm run test:e2e
```

Review generated screenshots and scenario README files before committing.
