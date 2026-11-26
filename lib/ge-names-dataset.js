//Georgian given names in Mkhedruli, document (stem) form: დავით, not დავითი
const meta = {
	title: 'Georgian given names',
	standard: 'none (common Georgian given names)',
	source: 'curated list, Mkhedruli; Latin by the national romanization (2002)',
	actual: '2026-11-12'
};

const columns = ['gender', 'name'];

const rows = `
	male გიორგი male დავით male ნიკოლოზ male ლუკა male ალექსანდრე male ირაკლი male ლევან male ზურაბ
	male გიგა male დიმიტრი male ნიკა male საბა male ლაშა male თორნიკე male გოჩა male ვახტანგ
	male მამუკა male ბექა male ოთარ male ზვიად
	female ნინო female მარიამ female ანა female თამარ female ელენე female ნათია female სალომე
	female ეკატერინე female მაკა female ნანა female ქეთევან female ლიკა female თეონა female ნია
	female ბარბარე female მაია female ლალი female ხათუნა female სოფიო female ია
`;

export { meta, columns, rows };
