//Georgia: subdivisions as listed in ISO 3166-2:GE (neutral standard, 12 entries)
const meta = {
	title: 'Georgia: ISO 3166-2 subdivisions, centres, cities',
	standard: 'ISO 3166-2:GE',
	source: 'ISO 3166-2 list; Georgian names in Mkhedruli',
	actual: '2026-11-12'
};

const columns = ['code', 'name', 'en', 'capital', 'cities'];

const sep = '|';

const rows = `
	GE-AB | აფხაზეთი | Abkhazia | სოხუმი | -
	GE-AJ | აჭარა | Adjara | ბათუმი | ქობულეთი
	GE-GU | გურია | Guria | ოზურგეთი | -
	GE-IM | იმერეთი | Imereti | ქუთაისი | ზესტაფონი
	GE-KA | კახეთი | Kakheti | თელავი | -
	GE-KK | ქვემო ქართლი | Kvemo Kartli | რუსთავი | მარნეული
	GE-MM | მცხეთა-მთიანეთი | Mtskheta-Mtianeti | მცხეთა | -
	GE-RL | რაჭა-ლეჩხუმი და ქვემო სვანეთი | Racha-Lechkhumi and Kvemo Svaneti | ამბროლაური | -
	GE-SZ | სამეგრელო-ზემო სვანეთი | Samegrelo-Zemo Svaneti | ზუგდიდი | ფოთი
	GE-SJ | სამცხე-ჯავახეთი | Samtskhe-Javakheti | ახალციხე | -
	GE-SK | შიდა ქართლი | Shida Kartli | გორი | -
	GE-TB | თბილისი | Tbilisi | თბილისი | -
`;

export { meta, columns, sep, rows };
