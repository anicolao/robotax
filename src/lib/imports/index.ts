export type ParsedLocalFile = {
	id: string;
	name: string;
	mediaType: string;
	bytes: Uint8Array;
};

export type ImportContext = {
	taxYear: number;
};

export type ImportResult = {
	facts: unknown[];
	warnings: string[];
};

export type ImportAdapter = {
	id: string;
	label: string;
	detect(file: ParsedLocalFile): Promise<number>;
	parse(file: ParsedLocalFile, context: ImportContext): Promise<ImportResult>;
};
