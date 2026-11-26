//alphabets (ANSI X3.4 classes, digits, VIN, pattern chars)
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const az = 'abcdefghijklmnopqrstuvwxyz';
const D09 = '0123456789';
const D29 = '23456789';
const AZ09 = AZ + D09;
const HEX = '0123456789abcdef';
const HEXU = '0123456789ABCDEF';

const _ascii = (a, b) => String.fromCharCode(...Array.from({ length: b - a + 1 }, (_, i) => a + i));

//ANSI X3.4 character classes
const X34 = {
	print: _ascii(0x20, 0x7e),
	graph: _ascii(0x21, 0x7e),
	alnum: AZ + az + D09,
	alpha: AZ + az,
	digit: D09,
	lower: az,
	upper: AZ,
	xdigit: HEX,
	punct: [..._ascii(0x21, 0x7e)].filter(c => !/[A-Za-z0-9]/.test(c)).join(''),
	space: ' ',
};

//pattern chars: # digit, N 2-9, A letter, C letter or digit, X letter or digit without I O; \c - literal c
//X: letter or digit without I O (serial numbers)
const AZ09X = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
const FILL = { '#': D09, N: D29, A: AZ, C: AZ09, X: AZ09X };

export { AZ, az, D09, D29, AZ09, AZ09X, HEX, HEXU, X34, FILL };
