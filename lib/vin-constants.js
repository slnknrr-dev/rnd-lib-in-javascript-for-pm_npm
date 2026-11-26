//ISO 3779 VIN: alphabet without I O Q, model year codes, transliteration values, weights
const VIN = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';
const VIN_YEAR = 'ABCDEFGHJKLMNPRSTVWXY123456789';
const VIN_VAL = Object.fromEntries(
	[...'A1B2C3D4E5F6G7H8J1K2L3M4N5P7R9S2T3U4V5W6X7Y8Z9'.match(/../g)].map(([c, v]) => [c, +v])
);
const VIN_W = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];

export { VIN, VIN_YEAR, VIN_VAL, VIN_W };
