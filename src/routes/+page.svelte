<script lang="ts">
	import { getLatestSupportedTaxYear, supportedTaxYears } from '$lib/tax/year';

	const latestTaxYear = getLatestSupportedTaxYear();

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
		.workspace {
			grid-template-columns: 1fr;
		}

		.step {
			min-height: auto;
		}
	}
</style>
