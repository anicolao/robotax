<script lang="ts">
	import {
		createDummyT1Pdf,
		downloadPdfBytes,
		T1_SMOKE_OUTPUT_FILENAME,
		T1_SMOKE_TEMPLATE
	} from '$lib/forms';
	import { getLatestSupportedTaxYear, supportedTaxYears } from '$lib/tax/year';

	const latestTaxYear = getLatestSupportedTaxYear();
	let isGeneratingT1 = $state(false);
	let t1GenerationError = $state<string | null>(null);
	let t1GenerationStatus = $state(
		'Ready to generate a dummy Ontario T1 PDF from the CRA fillable template.'
	);

	const workflowSteps = [
		{
			title: 'Import',
			detail: 'Select brokerage PDFs, slips, and CSV files from the local machine.'
		},
		{
			title: 'Normalize',
			detail:
				'Convert source documents into traceable tax facts for accounts, slips, holdings, and transactions.'
		},
		{
			title: 'Calculate',
			detail: 'Compute supported T1 lines and T1135 reporting data from tax-year configs.'
		},
		{
			title: 'Review',
			detail: 'Compare results against historical filed returns and export pre-filled CRA PDFs.'
		}
	];

	async function generateDummyT1() {
		isGeneratingT1 = true;
		t1GenerationError = null;
		t1GenerationStatus = 'Fetching CRA fillable template and applying dummy form values...';

		try {
			const pdfBytes = await createDummyT1Pdf();
			downloadPdfBytes(pdfBytes);
			t1GenerationStatus = `Downloaded ${T1_SMOKE_OUTPUT_FILENAME}.`;
		} catch (error) {
			t1GenerationError = error instanceof Error ? error.message : 'Unable to generate T1 PDF.';
			t1GenerationStatus = 'PDF generation failed.';
		} finally {
			isGeneratingT1 = false;
		}
	}
</script>

<svelte:head>
	<title>robotax</title>
	<meta name="description" content="A local-first Canadian T1 and T1135 preparation workbench." />
</svelte:head>

<main class="shell">
	<section class="intro" aria-labelledby="page-title">
		<div>
			<p class="eyebrow">Local-first Canadian tax workbench</p>
			<h1 id="page-title">robotax</h1>
			<p class="summary">
				Import brokerage documents, trace the derived tax facts, compute supported T1 and T1135
				values, and generate review-ready CRA PDFs without uploading personal documents.
			</p>
		</div>

		<div class="status-panel" aria-label="Project status">
			<div>
				<span class="label">Latest configured tax year</span>
				<strong>{latestTaxYear.year}</strong>
			</div>
			<div>
				<span class="label">Available years</span>
				<strong>{supportedTaxYears.map((year) => year.year).join(', ')}</strong>
			</div>
			<div>
				<span class="label">Runtime</span>
				<strong>Static browser app</strong>
			</div>
		</div>
	</section>

	<section class="workspace" aria-label="MVP workflow">
		{#each workflowSteps as step, index (step.title)}
			<article class="step">
				<span class="step-number">{index + 1}</span>
				<h2>{step.title}</h2>
				<p>{step.detail}</p>
			</article>
		{/each}
	</section>

	<section class="smoke-test" aria-labelledby="smoke-title">
		<div>
			<p class="eyebrow">PDF smoke test</p>
			<h2 id="smoke-title">Generate a dummy Ontario T1</h2>
			<p>
				Fetch the real 2025 CRA 5006-R Ontario T1 General fillable PDF and write deterministic dummy
				values into editable AcroForm fields. The generated PDF is only a technical smoke test.
			</p>
			<a
				href="https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/ontario/5006-r.html"
				rel="noreferrer"
				target="_blank"
			>
				CRA source: {T1_SMOKE_TEMPLATE.formLabel}
			</a>
		</div>

		<div class="smoke-actions">
			<button type="button" disabled={isGeneratingT1} onclick={generateDummyT1}>
				{isGeneratingT1 ? 'Generating...' : 'Download dummy Ontario T1 PDF'}
			</button>
			<p class:error={t1GenerationError}>{t1GenerationError ?? t1GenerationStatus}</p>
		</div>
	</section>
</main>

<style>
	:global(body) {
		margin: 0;
		background: #f7f7f4;
		color: #20231f;
		font-family:
			Inter,
			ui-sans-serif,
			system-ui,
			-apple-system,
			BlinkMacSystemFont,
			'Segoe UI',
			sans-serif;
	}

	:global(*) {
		box-sizing: border-box;
	}

	.shell {
		width: min(1120px, calc(100vw - 32px));
		margin: 0 auto;
		padding: 48px 0;
	}

	.intro {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(280px, 360px);
		gap: 32px;
		align-items: start;
		padding-bottom: 32px;
		border-bottom: 1px solid #d8d8d0;
	}

	.eyebrow,
	.label {
		margin: 0;
		color: #58615b;
		font-size: 0.82rem;
		font-weight: 700;
		letter-spacing: 0;
		text-transform: uppercase;
	}

	h1 {
		margin: 8px 0 16px;
		font-size: clamp(2.8rem, 8vw, 5.75rem);
		line-height: 0.95;
		letter-spacing: 0;
	}

	.summary {
		max-width: 760px;
		margin: 0;
		color: #39413c;
		font-size: 1.15rem;
		line-height: 1.65;
	}

	.status-panel {
		display: grid;
		gap: 18px;
		padding: 22px;
		border: 1px solid #c9cec6;
		border-radius: 8px;
		background: #ffffff;
		box-shadow: 0 18px 50px rgb(32 35 31 / 8%);
	}

	.status-panel div {
		display: grid;
		gap: 5px;
	}

	.status-panel strong {
		font-size: 1rem;
	}

	.workspace {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 16px;
		padding-top: 32px;
	}

	.smoke-test {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(260px, 360px);
		gap: 24px;
		align-items: start;
		margin-top: 32px;
		padding: 26px;
		border: 1px solid #c9cec6;
		border-radius: 8px;
		background: #ffffff;
	}

	.smoke-test h2 {
		margin: 8px 0 10px;
		font-size: 1.45rem;
	}

	.smoke-test p {
		max-width: 720px;
		margin: 0;
		color: #39413c;
		line-height: 1.6;
	}

	.smoke-test a {
		display: inline-block;
		margin-top: 14px;
		color: #155c3a;
		font-weight: 700;
		text-decoration-thickness: 2px;
		text-underline-offset: 3px;
	}

	.smoke-actions {
		display: grid;
		gap: 14px;
	}

	button {
		min-height: 44px;
		padding: 0 18px;
		border: 0;
		border-radius: 8px;
		background: #164f34;
		color: #ffffff;
		font: inherit;
		font-weight: 800;
		cursor: pointer;
	}

	button:disabled {
		background: #8c968f;
		cursor: wait;
	}

	.smoke-actions p {
		font-size: 0.95rem;
	}

	.smoke-actions .error {
		color: #9f1d1d;
		font-weight: 700;
	}

	.step {
		min-height: 220px;
		padding: 18px;
		border: 1px solid #d7d8cf;
		border-radius: 8px;
		background: #ffffff;
	}

	.step-number {
		display: inline-grid;
		width: 36px;
		height: 36px;
		place-items: center;
		border-radius: 999px;
		background: #e5f0dd;
		color: #214b2d;
		font-weight: 800;
	}

	h2 {
		margin: 28px 0 10px;
		font-size: 1.1rem;
		letter-spacing: 0;
	}

	.step p {
		margin: 0;
		color: #58615b;
		line-height: 1.55;
	}

	@media (max-width: 820px) {
		.shell {
			padding: 28px 0;
		}

		.intro,
		.workspace,
		.smoke-test {
			grid-template-columns: 1fr;
		}

		.step {
			min-height: auto;
		}
	}
</style>
