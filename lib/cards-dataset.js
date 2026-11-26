//payment card networks: IIN prefix ranges, number length
//random numbers, Luhn valid; for payment gateways use the provider's test numbers
const meta = {
	title: 'Payment card networks (IIN ranges)',
	standard: 'ISO/IEC 7812',
	source: 'public network IIN ranges',
	actual: '2026-11-12'
};

const columns = ['network', 'ranges', 'length'];

const sep = '|';

const rows = `
	visa | 4-4 | 16
	mastercard | 51-55, 2221-2720 | 16
	amex | 34-34, 37-37 | 15
	discover | 6011-6011, 65-65 | 16
	jcb | 3528-3589 | 16
	unionpay | 62-62 | 16
	mir | 2200-2204 | 16
`;

export { meta, columns, sep, rows };
