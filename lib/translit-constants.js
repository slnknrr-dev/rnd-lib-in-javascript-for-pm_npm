//transliteration tables
//ICAO 9303 part 3 (Russian foreign passport, MVD order): Cyrillic -> Latin
const RU_ICAO = {
	А: 'A', Б: 'B', В: 'V', Г: 'G', Д: 'D', Е: 'E', Ё: 'E', Ж: 'ZH', З: 'Z', И: 'I', Й: 'I',
	К: 'K', Л: 'L', М: 'M', Н: 'N', О: 'O', П: 'P', Р: 'R', С: 'S', Т: 'T', У: 'U', Ф: 'F',
	Х: 'KH', Ц: 'TS', Ч: 'CH', Ш: 'SH', Щ: 'SHCH', Ъ: 'IE', Ы: 'Y', Ь: '', Э: 'E', Ю: 'IU', Я: 'IA',
};

//Russian internal passport MRZ ("modernized KLER"): one Latin char or digit per Cyrillic letter
const RU_MRZ = {
	А: 'A', Б: 'B', В: 'V', Г: 'G', Д: 'D', Е: 'E', Ё: '2', Ж: 'J', З: 'Z', И: 'I', Й: 'Q',
	К: 'K', Л: 'L', М: 'M', Н: 'N', О: 'O', П: 'P', Р: 'R', С: 'S', Т: 'T', У: 'U', Ф: 'F',
	Х: 'H', Ц: 'C', Ч: '3', Ш: '4', Щ: 'W', Ъ: 'X', Ы: 'Y', Ь: '9', Э: '6', Ю: '7', Я: '8',
};

//Georgian national romanization (2002); apostrophes mark ejectives, dropped in MRZ
const GE_LATIN = {
	ა: 'a', ბ: 'b', გ: 'g', დ: 'd', ე: 'e', ვ: 'v', ზ: 'z', თ: 't', ი: 'i', კ: "k'", ლ: 'l',
	მ: 'm', ნ: 'n', ო: 'o', პ: "p'", ჟ: 'zh', რ: 'r', ს: 's', ტ: "t'", უ: 'u', ფ: 'p', ქ: 'k',
	ღ: 'gh', ყ: "q'", შ: 'sh', ჩ: 'ch', ც: 'ts', ძ: 'dz', წ: "ts'", ჭ: "ch'", ხ: 'kh', ჯ: 'j', ჰ: 'h',
};

//Cyrillic letters that look like Latin ones: Russian vehicle plates
const RU_PLATE = 'АВЕКМНОРСТУХ';

export { RU_ICAO, RU_MRZ, GE_LATIN, RU_PLATE };
