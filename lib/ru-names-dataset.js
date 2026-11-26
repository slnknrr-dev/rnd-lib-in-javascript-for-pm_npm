//Russian given names with patronymics (male names: patronymic for a son / for a daughter)
const meta = {
	title: 'Russian given names and patronymics',
	standard: 'none (common Russian given names)',
	source: 'curated list; patronymics by the standard rules (Илья -> Ильич / Ильинична)',
	actual: '2026-11-12'
};

const columns = ['gender', 'name', 'son', 'daughter'];

const sep = '|';

const rows = `
	male | Александр | Александрович | Александровна
	male | Алексей | Алексеевич | Алексеевна
	male | Андрей | Андреевич | Андреевна
	male | Антон | Антонович | Антоновна
	male | Артём | Артёмович | Артёмовна
	male | Борис | Борисович | Борисовна
	male | Вадим | Вадимович | Вадимовна
	male | Виктор | Викторович | Викторовна
	male | Владимир | Владимирович | Владимировна
	male | Дмитрий | Дмитриевич | Дмитриевна
	male | Евгений | Евгеньевич | Евгеньевна
	male | Егор | Егорович | Егоровна
	male | Иван | Иванович | Ивановна
	male | Игорь | Игоревич | Игоревна
	male | Илья | Ильич | Ильинична
	male | Кирилл | Кириллович | Кирилловна
	male | Константин | Константинович | Константиновна
	male | Максим | Максимович | Максимовна
	male | Михаил | Михайлович | Михайловна
	male | Никита | Никитич | Никитична
	male | Николай | Николаевич | Николаевна
	male | Олег | Олегович | Олеговна
	male | Павел | Павлович | Павловна
	male | Пётр | Петрович | Петровна
	male | Роман | Романович | Романовна
	male | Сергей | Сергеевич | Сергеевна
	male | Степан | Степанович | Степановна
	male | Фёдор | Фёдорович | Фёдоровна
	male | Юрий | Юрьевич | Юрьевна
	male | Ярослав | Ярославович | Ярославовна
	female | Алёна | - | -
	female | Алина | - | -
	female | Анастасия | - | -
	female | Анна | - | -
	female | Валентина | - | -
	female | Валерия | - | -
	female | Варвара | - | -
	female | Вера | - | -
	female | Виктория | - | -
	female | Галина | - | -
	female | Дарья | - | -
	female | Екатерина | - | -
	female | Елена | - | -
	female | Елизавета | - | -
	female | Ирина | - | -
	female | Ксения | - | -
	female | Любовь | - | -
	female | Людмила | - | -
	female | Маргарита | - | -
	female | Марина | - | -
	female | Мария | - | -
	female | Надежда | - | -
	female | Наталья | - | -
	female | Ольга | - | -
	female | Полина | - | -
	female | Светлана | - | -
	female | София | - | -
	female | Татьяна | - | -
	female | Юлия | - | -
	female | Яна | - | -
`;

export { meta, columns, sep, rows };
