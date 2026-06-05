import type { TaxYearConfig } from './types';

export const supportedTaxYears = [
	{
		year: 2025,
		label: '2025 tax year',
		provincePackage: 'Province-specific T1 General package',
		sources: [
			{
				label: 'CRA T1 income tax package',
				url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package.html',
				retrievedOn: '2026-06-05'
			},
			{
				label: 'CRA T1135 form page',
				url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/t1135.html',
				retrievedOn: '2026-06-05'
			}
		]
	}
] satisfies TaxYearConfig[];

export function getLatestSupportedTaxYear(): TaxYearConfig {
	return supportedTaxYears.reduce((latest, candidate) =>
		candidate.year > latest.year ? candidate : latest
	);
}

export function findSupportedTaxYear(year: number): TaxYearConfig | undefined {
	return supportedTaxYears.find((candidate) => candidate.year === year);
}
