import { describe, expect, it } from 'vitest';

import { findSupportedTaxYear, getLatestSupportedTaxYear } from './year';

describe('tax-year registry', () => {
	it('uses 2025 as the latest configured CRA package for the initial scaffold', () => {
		expect(getLatestSupportedTaxYear().year).toBe(2025);
	});

	it('returns undefined for unsupported years', () => {
		expect(findSupportedTaxYear(2024)).toBeUndefined();
	});
});
