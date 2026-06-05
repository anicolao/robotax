import { expect, test } from '@playwright/test';
import { TestStepHelper } from '../helpers/test-step-helper';

test('US-001: User opens the robotax workbench', async ({ page }, testInfo) => {
	const tester = new TestStepHelper(page, testInfo);
	tester.setMetadata('Workbench Shell', 'Verify the initial robotax workbench screen.');

	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');

	await tester.step('initial-load', {
		description: 'Workbench shell is visible',
		verifications: [
			{
				spec: 'Page title is robotax',
				check: async () => await expect(page).toHaveTitle('robotax')
			},
			{
				spec: 'Main robotax heading is visible',
				check: async () =>
					await expect(page.getByRole('heading', { name: 'robotax' })).toBeVisible()
			},
			{
				spec: 'Latest configured tax year is shown',
				check: async () => await expect(page.getByText('Latest configured tax year')).toBeVisible()
			},
			{
				spec: 'Static browser runtime is shown',
				check: async () => await expect(page.getByText('Static browser app')).toBeVisible()
			}
		],
		networkStatus: 'skip'
	});

	tester.generateDocs();
});
