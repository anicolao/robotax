export type PdfFormTemplate = {
	id: string;
	taxYear: number;
	label: string;
	sourceUrl: string;
	fieldMap: Record<string, string>;
};

export * from './t1-smoke';
