//ANSI INCITS 38 US state codes
const meta = {
	title: 'ANSI INCITS 38 US state codes',
	standard: 'ANSI INCITS 38 (FIPS 5-2)',
	source: 'INCITS 38:2009',
	actual: '2026-11-12'
};

const columns = ['alpha','numeric','kind'];

const rows = `
	AL 01 state AK 02 state AZ 04 state AR 05 state CA 06 state CO 08 state CT 09 state DE 10 state
	FL 12 state GA 13 state HI 15 state ID 16 state IL 17 state IN 18 state IA 19 state KS 20 state
	KY 21 state LA 22 state ME 23 state MD 24 state MA 25 state MI 26 state MN 27 state MS 28 state
	MO 29 state MT 30 state NE 31 state NV 32 state NH 33 state NJ 34 state NM 35 state NY 36 state
	NC 37 state ND 38 state OH 39 state OK 40 state OR 41 state PA 42 state RI 44 state SC 45 state
	SD 46 state TN 47 state TX 48 state UT 49 state VT 50 state VA 51 state WA 53 state WV 54 state
	WI 55 state WY 56 state DC 11 district AS 60 territory GU 66 territory MP 69 territory PR 72 territory UM 74 territory
	VI 78 territory
`;

export { meta, columns, rows };
