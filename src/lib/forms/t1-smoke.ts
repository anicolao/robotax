import { createQpdfRunner } from 'qpdf-run';
import { PDFDocument, StandardFonts } from 'pdf-lib';

export const T1_SMOKE_TEMPLATE = {
	taxYear: 2025,
	formId: '5006-r',
	formLabel: '5006-R Income Tax and Benefit Return (for ON only) - T1 General - 2025',
	sourcePageUrl:
		'https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/ontario/5006-r.html',
	fillablePdfUrl:
		'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5006-r/5006-r-fill-25e.pdf',
	retrievedOn: '2026-06-05'
} as const;

export const T1_SMOKE_OUTPUT_FILENAME = 'robotax-2025-ontario-t1-dummy-fillable.pdf';

const DUMMY_T1_VALUES = {
	ID_FirstNameInitial: 'Ada',
	ID_LastName: 'Taxpayer',
	ID_MailingAddress: '100 Robotax Lane',
	ID_City: 'Toronto',
	Prov_DropDown: 'ON',
	PostalCode: 'M5V2T6',
	EmailAddress: 'ada.taxpayer@example.invalid',
	NumericField_Comb9_CaptionTop_Field: '000000000',
	DateBirth_Comb: '19850412',
	'Prov_DropDown-Residence': 'ON',
	Line_10130_Amount: '12345.67',
	Line_13000_Specify: 'ROBOTAX DUMMY DATA - NOT FOR FILING',
	ForeignProperty_CheckBox: '2',
	OrganDonor_CheckBox: '2'
} as const;

type XfaFieldValues = Record<string, string>;

type XfaFormField = {
	path: string[];
	name: keyof typeof DUMMY_T1_VALUES;
	valueKind?: 'text' | 'float' | 'integer';
};

const DUMMY_T1_FORM_FIELDS: XfaFormField[] = [
	{ path: ['Page1', 'Identification'], name: 'ID_FirstNameInitial' },
	{ path: ['Page1', 'Identification'], name: 'ID_LastName' },
	{ path: ['Page1', 'Identification'], name: 'ID_MailingAddress' },
	{ path: ['Page1', 'Identification'], name: 'ID_City' },
	{ path: ['Page1', 'Identification'], name: 'Prov_DropDown' },
	{ path: ['Page1', 'Identification'], name: 'PostalCode' },
	{ path: ['Page1', 'Identification'], name: 'EmailAddress' },
	{ path: ['Page1', 'Identification'], name: 'NumericField_Comb9_CaptionTop_Field' },
	{ path: ['Page1', 'Identification'], name: 'DateBirth_Comb' },
	{ path: ['Page1', 'Residence_Info'], name: 'Prov_DropDown-Residence' },
	{
		path: ['Page2', 'Foreign_property', 'Line26600', 'Option2'],
		name: 'ForeignProperty_CheckBox',
		valueKind: 'integer'
	},
	{
		path: ['Page2', 'Organ_donor', 'Question', 'Option2'],
		name: 'OrganDonor_CheckBox',
		valueKind: 'integer'
	},
	{ path: ['Page3', 'Line10130'], name: 'Line_10130_Amount', valueKind: 'float' },
	{ path: ['Page3', 'Line13000'], name: 'Line_13000_Specify' }
];

const DUMMY_T1_ACROFORM_FIELDS = {
	ID_FirstNameInitial: 'form1[0].Page1[0].Identification[0].ID_FirstNameInitial[0]',
	ID_LastName: 'form1[0].Page1[0].Identification[0].ID_LastName[0]',
	ID_MailingAddress: 'form1[0].Page1[0].Identification[0].ID_MailingAddress[0]',
	ID_City: 'form1[0].Page1[0].Identification[0].ID_City[0]',
	Prov_DropDown: 'form1[0].Page1[0].Identification[0].Prov_DropDown[0]',
	PostalCode: 'form1[0].Page1[0].Identification[0].PostalCode_Comb_BordersAll[0].PostalCode[0]',
	EmailAddress: 'form1[0].Page1[0].Identification[0].EmailAddress[0]',
	NumericField_Comb9_CaptionTop_Field:
		'form1[0].Page1[0].Identification[0].NumericField_Comb9_CaptionTop[0].NumericField_Comb9_CaptionTop_Field[0]',
	DateBirth_Comb:
		'form1[0].Page1[0].Identification[0].DateBirth_Comb_BordersAll[0].DateBirth_Comb[0]',
	'Prov_DropDown-Residence': 'form1[0].Page1[0].Residence_Info[0].Prov_DropDown-Residence[0]',
	ForeignProperty_CheckBox:
		'form1[0].Page2[0].Foreign_property[0].Line26600[0].Option2[0].ForeignProperty_CheckBox[0]',
	OrganDonor_CheckBox:
		'form1[0].Page2[0].Organ_donor[0].Question[0].Option2[0].OrganDonor_CheckBox[0]',
	Line_10130_Amount: 'form1[0].Page3[0].Line10130[0].Line_10130_Amount[0]',
	Line_13000_Specify: 'form1[0].Page3[0].Line13000[0].Line_13000_Specify[0]'
} as const;

function pathStartsWith(fieldPath: string[], prefix: string[]): boolean {
	return prefix.every((part, index) => fieldPath[index] === part);
}

function escapeXml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&apos;');
}

function bytesToBinaryString(bytes: Uint8Array): string {
	const chunkSize = 0x8000;
	const chunks: string[] = [];
	for (let index = 0; index < bytes.length; index += chunkSize) {
		chunks.push(String.fromCharCode(...bytes.subarray(index, index + chunkSize)));
	}
	return chunks.join('');
}

function binaryStringToBytes(value: string): Uint8Array {
	const bytes = new Uint8Array(value.length);
	for (let index = 0; index < value.length; index += 1) {
		bytes[index] = value.charCodeAt(index) & 0xff;
	}
	return bytes;
}

function setXfaXmlValue(xml: string, fieldName: string, value: string): string {
	const escapedName = fieldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	const escapedValue = escapeXml(value);
	const selfClosing = new RegExp(`<${escapedName}([^>]*)\\/>`);
	if (selfClosing.test(xml)) {
		return xml.replace(selfClosing, `<${fieldName}$1>${escapedValue}</${fieldName}>`);
	}

	const paired = new RegExp(`<${escapedName}([^>]*)>[\\s\\S]*?<\\/${escapedName}\\s*>`);
	if (paired.test(xml)) {
		return xml.replace(paired, `<${fieldName}$1>${escapedValue}</${fieldName}>`);
	}

	throw new Error(`XFA field not found in T1 template: ${fieldName}`);
}

export function fillXfaDatasetXml(xml: string, values: XfaFieldValues): string {
	let filledXml = xml;
	for (const [fieldName, value] of Object.entries(values)) {
		filledXml = setXfaXmlValue(filledXml, fieldName, value);
	}
	return filledXml;
}

function formFieldXml(
	name: string,
	value: string,
	valueKind: NonNullable<XfaFormField['valueKind']> = 'text'
): string {
	return `<field name="${escapeXml(name)}"><value><${valueKind}>${escapeXml(value)}</${valueKind}></value></field>`;
}

function templateFieldValueXml(
	value: string,
	valueKind: NonNullable<XfaFormField['valueKind']> = 'text'
): string {
	return `<value><${valueKind}>${escapeXml(value)}</${valueKind}></value>`;
}

function findMatchingCloseTag(xml: string, openTagStart: number, tagName: string): number {
	const tagPattern = new RegExp(`<\\/?${tagName}\\b[^>]*\\/?>`, 'g');
	tagPattern.lastIndex = openTagStart;
	let depth = 0;

	for (let match = tagPattern.exec(xml); match; match = tagPattern.exec(xml)) {
		const tag = match[0];
		if (tag.endsWith('/>')) {
			continue;
		}
		if (tag.startsWith(`</${tagName}`)) {
			depth -= 1;
			if (depth === 0) {
				return match.index + tag.length;
			}
		} else {
			depth += 1;
		}
	}

	throw new Error(`Unable to locate closing ${tagName} tag in XFA template.`);
}

function replaceOrInsertTemplateFieldValue(
	fieldXml: string,
	fieldName: string,
	valueXml: string
): string {
	const tagPattern = /<\/?([A-Za-z_][\w:.-]*)\b[^>]*\/?>/g;
	let depth = 0;
	for (let match = tagPattern.exec(fieldXml); match; match = tagPattern.exec(fieldXml)) {
		const tag = match[0];
		const tagName = match[1];
		const isClosingTag = tag.startsWith('</');
		const isSelfClosingTag = tag.endsWith('/>');

		if (!isClosingTag && tagName === 'value' && depth === 1) {
			const valueEnd = findMatchingCloseTag(fieldXml, match.index, 'value');
			return `${fieldXml.slice(0, match.index)}${valueXml}${fieldXml.slice(valueEnd)}`;
		}

		if (isClosingTag) {
			depth -= 1;
		} else if (!isSelfClosingTag) {
			depth += 1;
		}
	}

	const uiEndIndex = fieldXml.indexOf('</ui>');
	if (uiEndIndex !== -1) {
		return `${fieldXml.slice(0, uiEndIndex + '</ui>'.length)}${valueXml}${fieldXml.slice(
			uiEndIndex + '</ui>'.length
		)}`;
	}

	const openingFieldEndIndex = fieldXml.indexOf('>');
	if (openingFieldEndIndex === -1) {
		throw new Error(`Unable to locate XFA template field opening tag: ${fieldName}`);
	}

	return `${fieldXml.slice(0, openingFieldEndIndex + 1)}${valueXml}${fieldXml.slice(
		openingFieldEndIndex + 1
	)}`;
}

function setXfaTemplateFieldValues(
	xml: string,
	fieldName: string,
	value: string,
	valueKind: NonNullable<XfaFormField['valueKind']> = 'text'
): string {
	const escapedName = fieldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	const fieldPattern = new RegExp(`<field\\b(?=[^>]*\\bname="${escapedName}")[^>]*>`, 'g');
	const valueXml = templateFieldValueXml(value, valueKind);
	let filledXml = '';
	let cursor = 0;
	let matchCount = 0;

	for (let match = fieldPattern.exec(xml); match; match = fieldPattern.exec(xml)) {
		const fieldStart = match.index;
		const fieldEnd = findMatchingCloseTag(xml, fieldStart, 'field');
		const fieldXml = xml.slice(fieldStart, fieldEnd);

		filledXml += xml.slice(cursor, fieldStart);
		filledXml += replaceOrInsertTemplateFieldValue(fieldXml, fieldName, valueXml);
		cursor = fieldEnd;
		fieldPattern.lastIndex = fieldEnd;
		matchCount += 1;
	}

	if (matchCount === 0) {
		throw new Error(`XFA template field not found in Ontario T1 template: ${fieldName}`);
	}

	return `${filledXml}${xml.slice(cursor)}`;
}

export function fillXfaTemplateXml(xml: string, values: XfaFieldValues): string {
	let filledXml = xml;
	for (const field of DUMMY_T1_FORM_FIELDS) {
		const value = values[field.name];
		if (value === undefined) {
			continue;
		}

		filledXml = setXfaTemplateFieldValues(filledXml, field.name, value, field.valueKind);
	}
	return filledXml;
}

function groupedFormFieldsXml(
	fields: XfaFormField[],
	values: XfaFieldValues,
	path: string[] = []
): string {
	const fieldXml = fields
		.filter(
			(field) =>
				field.path.length === path.length &&
				pathStartsWith(field.path, path) &&
				values[field.name] !== undefined
		)
		.map((field) => formFieldXml(field.name, values[field.name], field.valueKind))
		.join('');
	const childNames = new Set(
		fields
			.filter((field) => field.path.length > path.length && pathStartsWith(field.path, path))
			.map((field) => field.path[path.length])
	);
	const childXml = [...childNames]
		.map((childName) => {
			const childPath = [...path, childName];
			return `<instanceManager name="_${escapeXml(childName)}"/><subform name="${escapeXml(childName)}">${groupedFormFieldsXml(fields, values, childPath)}</subform>`;
		})
		.join('');

	return `${childXml}${fieldXml}`;
}

function insertXmlIntoNamedSubform(xml: string, subformName: string, childXml: string): string {
	const escapedName = subformName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	const selfClosingSubform = new RegExp(
		`(<subform\\b(?=[^>]*\\bname="${escapedName}")[^>]*)\\s*/>`
	);
	if (selfClosingSubform.test(xml)) {
		return xml.replace(selfClosingSubform, `$1>${childXml}</subform>`);
	}

	const openingSubform = new RegExp(`(<subform\\b(?=[^>]*\\bname="${escapedName}")[^>]*>)`);
	if (!openingSubform.test(xml)) {
		throw new Error(`Unable to locate XFA form-state subform: ${subformName}`);
	}

	return xml.replace(openingSubform, `$1${childXml}`);
}

export function fillXfaFormStateXml(xml: string, values: XfaFieldValues = DUMMY_T1_VALUES): string {
	let filledXml = xml;
	const pageNames = [
		...new Set(DUMMY_T1_FORM_FIELDS.map((field) => field.path[0]).filter(Boolean))
	];

	for (const pageName of pageNames) {
		const pageFields = DUMMY_T1_FORM_FIELDS.filter((field) => field.path[0] === pageName);
		if (!pageFields.some((field) => values[field.name] !== undefined)) {
			continue;
		}

		const firstFieldName = pageFields[0]?.name;
		if (!firstFieldName || filledXml.includes(`name="${firstFieldName}"`)) {
			continue;
		}

		filledXml = insertXmlIntoNamedSubform(
			filledXml,
			pageName,
			groupedFormFieldsXml(pageFields, values, [pageName])
		);
	}

	return filledXml;
}

function getStreamLengthObjectId(qdf: string, streamObjectId: string): string {
	const objectPattern = new RegExp(
		`(\\n${streamObjectId} 0 obj\\s*<<[\\s\\S]*?/Length\\s+)(\\d+)(\\s+0\\s+R[\\s\\S]*?>>\\s*stream\\n)`
	);
	const objectMatch = qdf.match(objectPattern);
	if (!objectMatch) {
		throw new Error(`Unable to locate QDF stream object ${streamObjectId}`);
	}

	return objectMatch[2];
}

function getTrailerValue(qdf: string, key: string): string | undefined {
	const trailerMatch = qdf.match(/trailer\s*<<([\s\S]*?)>>\s*startxref\s*(\d+)\s*%%EOF\s*$/);
	if (!trailerMatch) {
		throw new Error('Unable to locate QDF trailer.');
	}

	const valueMatch = trailerMatch[1].match(new RegExp(`/${key}\\s+([^\\n]+)`));
	return valueMatch?.[1].trim();
}

function getPreviousStartXref(qdf: string): string {
	const trailerMatch = qdf.match(/startxref\s*(\d+)\s*%%EOF\s*$/);
	if (!trailerMatch) {
		throw new Error('Unable to locate QDF startxref.');
	}

	return trailerMatch[1];
}

function formatXrefOffset(offset: number): string {
	return String(offset).padStart(10, '0');
}

type IncrementalStreamUpdate = {
	objectId: string;
	lengthObjectId: string;
	content: string;
};

function embeddedFileObject(
	objectId: string,
	lengthObjectId: string,
	content: string,
	prefix: string
): string {
	return `${prefix}${objectId} 0 obj
<<
  /Type /EmbeddedFile
  /Length ${lengthObjectId} 0 R
>>
stream
${content}
endstream
endobj
`;
}

function appendIncrementalStreamUpdates(qdf: string, updates: IncrementalStreamUpdate[]): string {
	const root = getTrailerValue(qdf, 'Root');
	const size = getTrailerValue(qdf, 'Size');
	if (!root || !size) {
		throw new Error('Unable to locate required QDF trailer values.');
	}

	const info = getTrailerValue(qdf, 'Info');
	const id = getTrailerValue(qdf, 'ID');
	const previousStartXref = getPreviousStartXref(qdf);
	let body = '';
	const offsets: Array<{ objectId: string; offset: number }> = [];
	let cursor = qdf.length;
	for (const [index, update] of updates.entries()) {
		const objectPrefix = index === 0 && qdf.endsWith('\n') ? '' : '\n';
		const streamObject = embeddedFileObject(
			update.objectId,
			update.lengthObjectId,
			update.content,
			objectPrefix
		);
		offsets.push({ objectId: update.objectId, offset: cursor });
		body += streamObject;
		cursor += streamObject.length;

		const lengthObject = `${update.lengthObjectId} 0 obj
${update.content.length}
endobj
`;
		offsets.push({ objectId: update.lengthObjectId, offset: cursor });
		body += lengthObject;
		cursor += lengthObject.length;
	}
	const xrefOffset = cursor;

	const trailerLines = ['trailer <<', `  /Size ${size}`, `  /Root ${root}`];
	if (info) {
		trailerLines.push(`  /Info ${info}`);
	}
	if (id) {
		trailerLines.push(`  /ID ${id}`);
	}
	trailerLines.push(`  /Prev ${previousStartXref}`, '>>');

	const xrefEntries = offsets
		.map(({ objectId, offset }) => `${objectId} 1\n${formatXrefOffset(offset)} 00000 n `)
		.join('\n');
	const xref = `xref
${xrefEntries}
${trailerLines.join('\n')}
startxref
${xrefOffset}
%%EOF
`;

	return `${qdf}${body}${xref}`;
}

export function fillT1QdfXfa(
	qdfBytes: Uint8Array,
	values: XfaFieldValues = DUMMY_T1_VALUES
): Uint8Array {
	let qdf = bytesToBinaryString(qdfBytes);
	const templateObjectMatch = qdf.match(/\(template\)\s+(\d+)\s+0\s+R/);
	if (!templateObjectMatch) {
		throw new Error('Unable to locate XFA template object reference in Ontario T1 QDF template.');
	}

	const datasetsObjectMatch = qdf.match(/\(datasets\)\s+(\d+)\s+0\s+R/);
	if (!datasetsObjectMatch) {
		throw new Error('Unable to locate XFA datasets object reference in Ontario T1 QDF template.');
	}

	const formObjectMatch = qdf.match(/\(form\)\s+(\d+)\s+0\s+R/);
	if (!formObjectMatch) {
		throw new Error('Unable to locate XFA form object reference in Ontario T1 QDF template.');
	}

	const templateObjectId = templateObjectMatch[1];
	const datasetsObjectId = datasetsObjectMatch[1];
	const formObjectId = formObjectMatch[1];
	const templatePattern = new RegExp(
		`(\\n${templateObjectId} 0 obj\\s*<<[\\s\\S]*?>>\\s*stream\\n)([\\s\\S]*?<template[\\s\\S]*?<\\/template\\s*>\\s*)(\\nendstream\\s*endobj)`
	);
	const templateMatch = qdf.match(templatePattern);
	if (!templateMatch) {
		throw new Error('Unable to locate XFA template stream in Ontario T1 QDF template.');
	}
	const datasetsPattern = new RegExp(
		`(\\n${datasetsObjectId} 0 obj\\s*<<[\\s\\S]*?>>\\s*stream\\n)([\\s\\S]*?<xfa:datasets[\\s\\S]*?<\\/xfa:datasets\\s*>\\s*)(\\nendstream\\s*endobj)`
	);
	const datasetsMatch = qdf.match(datasetsPattern);
	if (!datasetsMatch) {
		throw new Error('Unable to locate XFA datasets stream in Ontario T1 QDF template.');
	}
	const formPattern = new RegExp(
		`(\\n${formObjectId} 0 obj\\s*<<[\\s\\S]*?>>\\s*stream\\n)([\\s\\S]*?<form[\\s\\S]*?<\\/form\\s*>\\s*)(\\nendstream\\s*endobj)`
	);
	const formMatch = qdf.match(formPattern);
	if (!formMatch) {
		throw new Error('Unable to locate XFA form-state stream in Ontario T1 QDF template.');
	}

	const filledTemplate = fillXfaTemplateXml(templateMatch[2], values);
	const filledDatasets = fillXfaDatasetXml(datasetsMatch[2], values);
	const formState = fillXfaFormStateXml(formMatch[2], values);
	qdf = appendIncrementalStreamUpdates(qdf, [
		{
			objectId: templateObjectId,
			lengthObjectId: getStreamLengthObjectId(qdf, templateObjectId),
			content: filledTemplate
		},
		{
			objectId: datasetsObjectId,
			lengthObjectId: getStreamLengthObjectId(qdf, datasetsObjectId),
			content: filledDatasets
		},
		{
			objectId: formObjectId,
			lengthObjectId: getStreamLengthObjectId(qdf, formObjectId),
			content: formState
		}
	]);

	return binaryStringToBytes(qdf);
}

export const fillT1QdfXfaDatasets = fillT1QdfXfa;

export async function fillT1AcroFormPdf(
	pdfBytes: Uint8Array,
	values: XfaFieldValues = DUMMY_T1_VALUES
): Promise<Uint8Array> {
	const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
	const form = pdfDoc.getForm();
	const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

	form
		.getTextField(DUMMY_T1_ACROFORM_FIELDS.ID_FirstNameInitial)
		.setText(values.ID_FirstNameInitial);
	form.getTextField(DUMMY_T1_ACROFORM_FIELDS.ID_LastName).setText(values.ID_LastName);
	form.getTextField(DUMMY_T1_ACROFORM_FIELDS.ID_MailingAddress).setText(values.ID_MailingAddress);
	form.getTextField(DUMMY_T1_ACROFORM_FIELDS.ID_City).setText(values.ID_City);
	form.getDropdown(DUMMY_T1_ACROFORM_FIELDS.Prov_DropDown).select(values.Prov_DropDown);
	form.getTextField(DUMMY_T1_ACROFORM_FIELDS.PostalCode).setText(values.PostalCode);
	form.getTextField(DUMMY_T1_ACROFORM_FIELDS.EmailAddress).setText(values.EmailAddress);
	form
		.getTextField(DUMMY_T1_ACROFORM_FIELDS.NumericField_Comb9_CaptionTop_Field)
		.setText(values.NumericField_Comb9_CaptionTop_Field);
	form.getTextField(DUMMY_T1_ACROFORM_FIELDS.DateBirth_Comb).setText(values.DateBirth_Comb);
	form
		.getDropdown(DUMMY_T1_ACROFORM_FIELDS['Prov_DropDown-Residence'])
		.select(values['Prov_DropDown-Residence']);
	form.getCheckBox(DUMMY_T1_ACROFORM_FIELDS.ForeignProperty_CheckBox).check();
	form.getCheckBox(DUMMY_T1_ACROFORM_FIELDS.OrganDonor_CheckBox).check();
	form.getTextField(DUMMY_T1_ACROFORM_FIELDS.Line_10130_Amount).setText(values.Line_10130_Amount);
	form.getTextField(DUMMY_T1_ACROFORM_FIELDS.Line_13000_Specify).setText(values.Line_13000_Specify);
	form.updateFieldAppearances(font);

	return await pdfDoc.save({ useObjectStreams: false });
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
	const arrayBuffer = new ArrayBuffer(bytes.byteLength);
	new Uint8Array(arrayBuffer).set(bytes);
	return arrayBuffer;
}

export async function createDummyT1Pdf(fetchPdf: typeof fetch = fetch): Promise<Uint8Array> {
	const response = await fetchPdf(T1_SMOKE_TEMPLATE.fillablePdfUrl);
	if (!response.ok) {
		throw new Error(
			`Failed to fetch CRA Ontario T1 fillable template: ${response.status} ${response.statusText}`
		);
	}

	const qpdf = await createQpdfRunner({
		workerUrl: new URL('qpdf-run/worker', import.meta.url),
		qpdfJsUrl: new URL('qpdf-run/qpdf.js', import.meta.url),
		wasmUrl: new URL('qpdf-run/qpdf.wasm', import.meta.url),
		timeoutMs: 60000
	});

	try {
		const decryptedPdfBytes = await qpdf.runOne({
			input: new Uint8Array(await response.arrayBuffer()),
			inputName: 'ontario-t1-fillable.pdf',
			outputName: 'ontario-t1-fillable-decrypted.pdf',
			args: [
				'--password=',
				'--decrypt',
				'--',
				'ontario-t1-fillable.pdf',
				'ontario-t1-fillable-decrypted.pdf'
			]
		});

		return await fillT1AcroFormPdf(decryptedPdfBytes);
	} finally {
		await qpdf.destroy();
	}
}

export function downloadPdfBytes(bytes: Uint8Array, filename = T1_SMOKE_OUTPUT_FILENAME) {
	const blob = new Blob([toArrayBuffer(bytes)], { type: 'application/pdf' });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement('a');
	anchor.href = url;
	anchor.download = filename;
	anchor.rel = 'noreferrer';
	document.body.append(anchor);
	anchor.click();
	anchor.remove();
	URL.revokeObjectURL(url);
}
