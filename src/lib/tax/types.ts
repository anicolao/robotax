export type TaxYear = number;

export type SourceReference = {
	label: string;
	url: string;
	retrievedOn: string;
};

export type TaxYearConfig = {
	year: TaxYear;
	label: string;
	provincePackage: string;
	sources: SourceReference[];
};

export type SourceKind = 'pdf' | 'csv' | 'manual' | 'derived';

export type Provenance = {
	sourceFileId: string;
	sourceKind: SourceKind;
	parserId?: string;
	page?: number;
	row?: number;
	rawText?: string;
};

export type MoneyAmount = {
	amount: number;
	currency: string;
};

export type TaxFact = {
	id: string;
	kind: string;
	taxYear: TaxYear;
	provenance: Provenance[];
};

export type DerivedTaxLine = {
	line: string;
	label: string;
	value: MoneyAmount;
	provenance: Provenance[];
};
