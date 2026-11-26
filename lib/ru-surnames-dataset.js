//Russian surnames, masculine form; feminine form by rule (-ов / -ев / -ин +а, -ский -> -ская, -ой -> -ая, others unchanged)
const meta = {
	title: 'Russian surnames',
	standard: 'none (common Russian surnames)',
	source: 'curated list; feminine forms by the standard rules',
	actual: '2026-11-12'
};

const columns = ['name'];

const rows = `
	Иванов Смирнов Кузнецов Попов Васильев Петров Соколов Михайлов Новиков Фёдоров Морозов Волков
	Алексеев Лебедев Семёнов Егоров Павлов Козлов Степанов Николаев Орлов Андреев Макаров Никитин
	Захаров Зайцев Соловьёв Борисов Яковлев Григорьев Романов Воробьёв Сергеев Фролов Королёв Ильин
	Сорокин Виноградов Медведев Калинин Фомин Голубев Тихонов Белов Журавлёв Гончаров
	Достоевский Вишневский Ковальский Покровский Трубецкой Толстой Донской
	Черных Седых Шевченко Бондаренко Ким
`;

export { meta, columns, rows };
