export type ValidationSeverity = 'info' | 'warning' | 'error';

export type ValidationMessage = {
	id: string;
	severity: ValidationSeverity;
	message: string;
	factIds?: string[];
};
