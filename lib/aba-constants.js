//ABA RTN prefixes: 01-12 Federal Reserve, 21-32 thrift
const ABA_PREFIX = [
	...Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')),
	...Array.from({ length: 12 }, (_, i) => String(i + 21)),
];

export { ABA_PREFIX };
