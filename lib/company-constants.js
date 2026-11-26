//companies: name parts, legal forms, activity codes
//names are invented from generic parts; a coincidence with a real company is possible

//en: '<Surname> <Industry> <Suffix>' / '<Prefix><root> <Suffix>'
const EN_INDUSTRY = ['Logistics', 'Software', 'Consulting', 'Foods', 'Energy', 'Media', 'Construction', 'Systems', 'Holdings', 'Partners', 'Labs', 'Analytics'];
const EN_PREFIX = ['Blue', 'North', 'Bright', 'Prime', 'Silver', 'Green', 'Rapid', 'Next', 'True', 'Clear'];
const EN_ROOT = ['wave', 'point', 'stone', 'bridge', 'field', 'line', 'path', 'gate', 'core', 'leaf'];
const EN_SUFFIX = ['LLC', 'Inc.', 'Corp.', 'Ltd.', 'Group'];

//ru: brand '«Стройинвест»' = prefix + root (no grammatical agreement needed)
const RU_PREFIX = ['Техно', 'Строй', 'Агро', 'Энерго', 'Транс', 'Медиа', 'Инфо', 'Пром', 'Эко', 'Мега', 'Евро', 'Сиб'];
const RU_ROOT = ['сервис', 'инвест', 'групп', 'трейд', 'логистик', 'проект', 'систем', 'холдинг', 'ресурс', 'маркет', 'снаб', 'лайн'];

//legal form: short, full, ИНН / ОГРН type
const RU_FORMS = [
	['ООО', 'Общество с ограниченной ответственностью'],
	['АО', 'Акционерное общество'],
	['ПАО', 'Публичное акционерное общество'],
];

//ОКВЭД 2 (OK 029-2014), common activity codes
const OKVED = [
	['62.01', 'Разработка компьютерного программного обеспечения'],
	['47.11', 'Торговля розничная преимущественно пищевыми продуктами, включая напитки, и табачными изделиями в неспециализированных магазинах'],
	['46.90', 'Торговля оптовая неспециализированная'],
	['49.41', 'Деятельность автомобильного грузового транспорта'],
	['41.20', 'Строительство жилых и нежилых зданий'],
	['56.10', 'Деятельность ресторанов и услуги по доставке продуктов питания'],
	['68.20', 'Аренда и управление собственным или арендованным недвижимым имуществом'],
	['70.22', 'Консультирование по вопросам коммерческой деятельности и управления'],
];

//ka: 'შპს „GeoTech“' (LLC), 'სს' (JSC); brand in Latin
const KA_FORMS = [['შპს', 'შეზღუდული პასუხისმგებლობის საზოგადოება'], ['სს', 'სააქციო საზოგადოება']];
const KA_BRAND_PREFIX = ['Geo', 'Kartli', 'Iberia', 'Colchis', 'Caucasus'];
const KA_BRAND_ROOT = ['Tech', 'Trans', 'Build', 'Food', 'Logistics', 'Energy', 'Trade'];

export { EN_INDUSTRY, EN_PREFIX, EN_ROOT, EN_SUFFIX, RU_PREFIX, RU_ROOT, RU_FORMS, OKVED, KA_FORMS, KA_BRAND_PREFIX, KA_BRAND_ROOT };
