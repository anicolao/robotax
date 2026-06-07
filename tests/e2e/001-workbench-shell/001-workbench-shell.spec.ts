import { expect, test } from '@playwright/test';
import { readFile, stat } from 'node:fs/promises';
import { PDFDocument } from 'pdf-lib';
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
			},
			{
				spec: 'Dummy T1 download action is visible',
				check: async () =>
					await expect(
						page.getByRole('button', { name: 'Download dummy Ontario T1 PDF' })
					).toBeVisible()
			}
		],
		networkStatus: 'skip'
	});

	const downloadPromise = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Download dummy Ontario T1 PDF' }).click();
	const download = await downloadPromise;
	expect(download.suggestedFilename()).toBe('robotax-2025-ontario-t1-dummy-fillable.pdf');
	expect(await download.failure()).toBeNull();
	const downloadedPath = await download.path();
	expect(downloadedPath).not.toBeNull();
	expect((await stat(downloadedPath as string)).size).toBeGreaterThan(500000);
	const downloadedPdf = await PDFDocument.load(await readFile(downloadedPath as string));
	const downloadedForm = downloadedPdf.getForm();
	expect(
		downloadedForm
			.getTextField('form1[0].Page1[0].Identification[0].ID_FirstNameInitial[0]')
			.getText()
	).toBe('Ada');
	expect(
		downloadedForm.getTextField('form1[0].Page1[0].Identification[0].ID_LastName[0]').getText()
	).toBe('Taxpayer');
	expect(
		downloadedForm
			.getTextField(
				'form1[0].Page1[0].Identification[0].PostalCode_Comb_BordersAll[0].PostalCode[0]'
			)
			.getText()
	).toBe('M5V2T6');
	expect(
		downloadedForm.getTextField('form1[0].Page3[0].Line10130[0].Line_10130_Amount[0]').getText()
	).toBe('12345.67');
	expect(
		downloadedForm.getTextField('form1[0].Page3[0].Line13000[0].Line_13000_Specify[0]').getText()
	).toBe('ROBOTAX DUMMY DATA - NOT FOR FILING');

	await tester.step('download-dummy-t1', {
		description: 'Dummy T1 PDF download completes',
		verifications: [
			{
				spec: 'Download status is shown',
				check: async () =>
					await expect(
						page.getByText('Downloaded robotax-2025-ontario-t1-dummy-fillable.pdf.')
					).toBeVisible()
			},
			{
				spec: 'Download button is available again',
				check: async () =>
					await expect(
						page.getByRole('button', { name: 'Download dummy Ontario T1 PDF' })
					).toBeEnabled()
			}
		],
		networkStatus: 'skip'
	});

	tester.generateDocs();
});
