//English given names
const meta = {
	title: 'English given names',
	standard: 'none (common US given names)',
	source: 'curated list',
	actual: '2026-11-12'
};

const columns = ['gender','name'];

const rows = `
	male James male John male Robert male Michael male William male David male Richard male Joseph
	male Thomas male Charles male Christopher male Daniel male Matthew male Anthony male Mark male Steven
	male Paul male Andrew male Joshua male Kevin male Brian male George male Edward male Ryan
	male Jacob male Nicholas male Eric male Jonathan male Benjamin male Samuel female Mary female Patricia
	female Jennifer female Linda female Elizabeth female Barbara female Susan female Jessica female Sarah female Karen
	female Lisa female Nancy female Betty female Margaret female Sandra female Ashley female Emily female Donna
	female Michelle female Carol female Amanda female Melissa female Deborah female Stephanie female Rebecca female Laura
	female Sophia female Olivia female Emma female Hannah
`;

export { meta, columns, rows };
