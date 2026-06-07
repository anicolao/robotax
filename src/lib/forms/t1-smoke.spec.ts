import { describe, expect, it } from 'vitest';

import {
	fillT1QdfXfaDatasets,
	fillXfaDatasetXml,
	fillXfaFormStateXml,
	fillXfaTemplateXml
} from './t1-smoke';

describe('Ontario T1 XFA smoke filler', () => {
	it('fills self-closing and paired XFA dataset fields', () => {
		const xml = '<xfa:datasets><ID_FirstNameInitial/><ID_LastName>Old</ID_LastName></xfa:datasets>';

		expect(
			fillXfaDatasetXml(xml, {
				ID_FirstNameInitial: 'Ada',
				ID_LastName: 'Taxpayer & Co'
			})
		).toBe(
			'<xfa:datasets><ID_FirstNameInitial>Ada</ID_FirstNameInitial><ID_LastName>Taxpayer &amp; Co</ID_LastName></xfa:datasets>'
		);
	});

	it('patches the datasets stream and updates the referenced stream length', () => {
		const qdf = [
			'3 0 obj',
			'<<',
			'  /XFA [',
			'    (template)',
			'    20 0 R',
			'    (datasets)',
			'    24 0 R',
			'    (form)',
			'    30 0 R',
			'  ]',
			'>>',
			'endobj',
			'',
			'1 0 obj',
			'<<>>',
			'endobj',
			'',
			'20 0 obj',
			'<<',
			'  /Type /EmbeddedFile',
			'  /Length 21 0 R',
			'>>',
			'stream',
			'<template xmlns="http://www.xfa.org/schema/xfa-template/3.3/"><field name="ID_FirstNameInitial"><ui><textEdit/></ui></field></template>',
			'endstream',
			'endobj',
			'',
			'21 0 obj',
			'137',
			'endobj',
			'',
			'24 0 obj',
			'<<',
			'  /Type /EmbeddedFile',
			'  /Length 25 0 R',
			'>>',
			'stream',
			'<xfa:datasets><ID_FirstNameInitial/></xfa:datasets>',
			'endstream',
			'endobj',
			'',
			'25 0 obj',
			'52',
			'endobj',
			'',
			'30 0 obj',
			'<<',
			'  /Type /EmbeddedFile',
			'  /Length 31 0 R',
			'>>',
			'stream',
			'<form xmlns="http://www.xfa.org/schema/xfa-form/2.8/"><subform name="form1"><subform name="Page1"/></subform></form>',
			'endstream',
			'endobj',
			'',
			'31 0 obj',
			'85',
			'endobj',
			'',
			'trailer <<',
			'  /Info 2 0 R',
			'  /Root 1 0 R',
			'  /Size 32',
			'  /ID [<abc><def>]',
			'>>',
			'startxref',
			'123',
			'%%EOF'
		].join('\n');

		const output = new TextDecoder().decode(
			fillT1QdfXfaDatasets(new TextEncoder().encode(qdf), {
				ID_FirstNameInitial: 'Ada'
			})
		);

		expect(output).toContain('<ID_FirstNameInitial>Ada</ID_FirstNameInitial>');
		expect(output).toContain(
			'<field name="ID_FirstNameInitial"><ui><textEdit/></ui><value><text>Ada</text></value></field>'
		);
		expect(output).toContain('25 0 obj\n75\nendobj');
		expect(output).toContain(
			'<field name="ID_FirstNameInitial"><value><text>Ada</text></value></field>'
		);
		expect(output).toContain('<subform name="Page1"><instanceManager name="_Identification"/>');
		expect(output).toContain('/Prev 123');
		expect(output).toContain('20 1\n');
		expect(output).toContain('24 1\n');
		expect(output).toContain('30 1\n');
	});

	it('adds XFA form-state field values to the existing CRA runtime form packet', () => {
		const output = fillXfaFormStateXml(
			[
				'<form checksum="cra" xmlns="http://www.xfa.org/schema/xfa-form/2.8/">',
				'<subform name="form1">',
				'<subform name="Page1"><subform name="Page_number"/></subform>',
				'<subform name="Page2"/>',
				'<subform name="Page3"/>',
				'</subform>',
				'</form>'
			].join(''),
			{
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
			}
		);

		expect(output).toContain('<subform name="Identification">');
		expect(output).toContain(
			'<field name="ID_LastName"><value><text>Taxpayer</text></value></field>'
		);
		expect(output).toContain(
			'<field name="ForeignProperty_CheckBox"><value><integer>2</integer></value></field>'
		);
		expect(output).toContain('<subform name="Line10130">');
		expect(output).toContain(
			'<field name="Line_10130_Amount"><value><float>12345.67</float></value></field>'
		);
		expect(output).toContain('<subform name="Page_number"/>');
		expect(output).toContain('checksum="cra"');
	});

	it('writes dummy values into XFA template field defaults', () => {
		const output = fillXfaTemplateXml(
			[
				'<template xmlns="http://www.xfa.org/schema/xfa-template/3.3/">',
				'<field name="ID_FirstNameInitial"><ui><textEdit/></ui></field>',
				'<field name="ID_LastName"><caption><value><text>Last name</text></value></caption></field>',
				'<field name="Line_10130_Amount"><ui><numericEdit/></ui><value><float>0</float></value></field>',
				'</template>'
			].join(''),
			{
				ID_FirstNameInitial: 'Ada',
				ID_LastName: 'Taxpayer',
				Line_10130_Amount: '12345.67'
			}
		);

		expect(output).toContain(
			'<field name="ID_FirstNameInitial"><ui><textEdit/></ui><value><text>Ada</text></value></field>'
		);
		expect(output).toContain(
			'<field name="ID_LastName"><value><text>Taxpayer</text></value><caption><value><text>Last name</text></value></caption></field>'
		);
		expect(output).toContain(
			'<field name="Line_10130_Amount"><ui><numericEdit/></ui><value><float>12345.67</float></value></field>'
		);
	});
});
