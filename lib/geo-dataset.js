//city centres for points on land: capitals and large cities of countries-dataset.js (approximate, WGS 84)
const meta = {
	title: 'City centres (WGS 84)',
	standard: 'ISO 6709 coordinates, WGS 84',
	source: 'approximate city centres (about 0.01 degree), not survey data',
	actual: '2026-11-12'
};

const columns = ['country', 'city', 'lat', 'lon'];

const sep = '|';

const rows = `
	DE | Berlin | 52.5200 | 13.4050
	FR | Paris | 48.8566 | 2.3522
	GB | London | 51.5074 | -0.1278
	ES | Madrid | 40.4168 | -3.7038
	IT | Rome | 41.9028 | 12.4964
	NL | Amsterdam | 52.3676 | 4.9041
	PL | Warsaw | 52.2297 | 21.0122
	SE | Stockholm | 59.3293 | 18.0686
	IE | Dublin | 53.3498 | -6.2603
	PT | Lisbon | 38.7223 | -9.1393
	US | Washington | 38.9072 | -77.0369
	US | New York | 40.7128 | -74.0060
	CA | Ottawa | 45.4215 | -75.6972
	CA | Toronto | 43.6532 | -79.3832
	MX | Mexico City | 19.4326 | -99.1332
	BR | Brasilia | -15.7939 | -47.8828
	BR | Sao Paulo | -23.5505 | -46.6333
	AR | Buenos Aires | -34.6037 | -58.3816
	CL | Santiago | -33.4489 | -70.6693
	JP | Tokyo | 35.6762 | 139.6503
	IN | New Delhi | 28.6139 | 77.2090
	IN | Mumbai | 19.0760 | 72.8777
	CN | Beijing | 39.9042 | 116.4074
	CN | Shanghai | 31.2304 | 121.4737
	KR | Seoul | 37.5665 | 126.9780
	SG | Singapore | 1.3521 | 103.8198
	AU | Canberra | -35.2809 | 149.1300
	AU | Sydney | -33.8688 | 151.2093
	NZ | Wellington | -41.2865 | 174.7762
	NZ | Auckland | -36.8485 | 174.7633
	ZA | Pretoria | -25.7479 | 28.2293
	ZA | Johannesburg | -26.2041 | 28.0473
	NG | Abuja | 9.0765 | 7.3986
	NG | Lagos | 6.5244 | 3.3792
	EG | Cairo | 30.0444 | 31.2357
	KE | Nairobi | -1.2921 | 36.8219
	RU | Moscow | 55.7558 | 37.6173
	RU | Saint Petersburg | 59.9311 | 30.3609
	RU | Novosibirsk | 55.0084 | 82.9357
	RU | Yekaterinburg | 56.8389 | 60.6057
	RU | Kazan | 55.7963 | 49.1088
	GE | Tbilisi | 41.7151 | 44.8271
	GE | Batumi | 41.6168 | 41.6367
	GE | Kutaisi | 42.2679 | 42.6946
`;

export { meta, columns, sep, rows };
