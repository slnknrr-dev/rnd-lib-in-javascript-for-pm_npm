//chi-square goodness of fit for a uniform distribution over k buckets
//threshold: mean + 6 sigma of the chi-square distribution (k - 1 degrees of freedom), fixed seeds -> no flakiness
export const chiUniform = (counts) => {
	const k = counts.length, n = counts.reduce((a, b) => a + b, 0), e = n / k;
	const chi = counts.reduce((s, c) => s + (c - e) ** 2 / e, 0);
	const df = k - 1;
	return { chi, limit: df + 6 * Math.sqrt(2 * df), ok: chi < df + 6 * Math.sqrt(2 * df) };
};

//share of ones per bit position, all must be near 0.5
export const bitBalance = (values, bits = 32) => {
	const ones = new Array(bits).fill(0);
	for (const v of values) for (let b = 0; b < bits; ++b) ones[b] += (v >>> b) & 1;
	return ones.map(x => x / values.length);
};
