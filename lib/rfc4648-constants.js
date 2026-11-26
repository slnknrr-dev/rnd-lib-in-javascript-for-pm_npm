//RFC 4648: alphabet, bits per char, pad block
const B4648 = {
	base16: ['0123456789ABCDEF', 4, 1],
	base32: ['ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', 5, 8],
	base32hex: ['0123456789ABCDEFGHIJKLMNOPQRSTUV', 5, 8],
	base64: ['ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', 6, 4],
	base64url: ['ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', 6, 4],
};

export { B4648 };
