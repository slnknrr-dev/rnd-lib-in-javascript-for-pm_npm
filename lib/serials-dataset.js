//device serial numbers: LOOK-ALIKE formats only (vendors do not publish their schemes; not real, not valid)
//pattern chars: # digit, A letter, C letter or digit, X letter or digit without I O (Apple / Dell style), other - literal
//several patterns per vendor: separated by ','
const meta = {
	title: 'Device serial numbers (look-alike formats)',
	standard: 'none (vendor formats are not public)',
	source: 'formats seen on public product labels; generated values are not real serial numbers',
	actual: '2026-11-12'
};

const columns = ['vendor', 'patterns', 'note'];

const sep = '|';

const rows = `
	apple | XXXXXXXXXX, XXXXXXXXXXXX | 10 random chars since 2021, 12 chars before
	dell | XXXXXXX | service tag, 7 chars
	lenovo | AACCCCCC | 8 chars
	hp | ###AA##C#C | 10 chars
	asus | AACAAC##A### | 12 chars
	gigabyte | S\\N############ | SN + 12 digits
	msi | A###A######## | 13 chars
	intel | A###A### | processor batch style
	amd | #AA####A##### | 13 chars
	nvidia | ############# | board serial, 13 digits
	samsung | A##A###CCCC | 11 chars
	xiaomi | #####/######## | 14 chars with a slash
`;

export { meta, columns, sep, rows };
