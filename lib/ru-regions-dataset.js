//Russia: federal subjects as listed in ISO 3166-2:RU (neutral standard, 83 entries)
//okato: first 2 digits of OKATO (internal passport series), plates: vehicle region codes (base code first, extra codes partial)
const meta = {
	title: 'Russia: ISO 3166-2 subdivisions, OKATO, vehicle region codes, centres',
	standard: 'ISO 3166-2:RU; OKATO (OK 019-95); vehicle region codes (GOST R 50577)',
	source: 'ISO 3166-2 list; OKATO and vehicle codes from public registers, not verified against the primary source; extra vehicle codes listed only for large regions',
	actual: '2026-11-12'
};

const columns = ['code', 'name', 'en', 'okato', 'plates', 'capital', 'cities'];

const sep = '|';

const rows = `
	RU-AD | Республика Адыгея | Adygea | 79 | 01 | Майкоп | -
	RU-AL | Республика Алтай | Altai Republic | 84 | 04 | Горно-Алтайск | -
	RU-BA | Республика Башкортостан | Bashkortostan | 80 | 02, 102, 702 | Уфа | Стерлитамак
	RU-BU | Республика Бурятия | Buryatia | 81 | 03 | Улан-Удэ | -
	RU-CE | Чеченская Республика | Chechnya | 96 | 95 | Грозный | -
	RU-CU | Чувашская Республика | Chuvashia | 97 | 21, 121 | Чебоксары | -
	RU-DA | Республика Дагестан | Dagestan | 82 | 05 | Махачкала | -
	RU-IN | Республика Ингушетия | Ingushetia | 26 | 06 | Магас | -
	RU-KB | Кабардино-Балкарская Республика | Kabardino-Balkaria | 83 | 07 | Нальчик | -
	RU-KL | Республика Калмыкия | Kalmykia | 85 | 08 | Элиста | -
	RU-KC | Карачаево-Черкесская Республика | Karachay-Cherkessia | 91 | 09 | Черкесск | -
	RU-KR | Республика Карелия | Karelia | 86 | 10 | Петрозаводск | -
	RU-KK | Республика Хакасия | Khakassia | 95 | 19 | Абакан | -
	RU-KO | Республика Коми | Komi | 87 | 11 | Сыктывкар | -
	RU-ME | Республика Марий Эл | Mari El | 88 | 12 | Йошкар-Ола | -
	RU-MO | Республика Мордовия | Mordovia | 89 | 13, 113 | Саранск | -
	RU-SA | Республика Саха (Якутия) | Sakha | 98 | 14 | Якутск | -
	RU-SE | Республика Северная Осетия — Алания | North Ossetia–Alania | 90 | 15 | Владикавказ | -
	RU-TA | Республика Татарстан | Tatarstan | 92 | 16, 116, 716 | Казань | Набережные Челны
	RU-TY | Республика Тыва | Tuva | 93 | 17 | Кызыл | -
	RU-UD | Удмуртская Республика | Udmurtia | 94 | 18 | Ижевск | -
	RU-ALT | Алтайский край | Altai Krai | 01 | 22 | Барнаул | -
	RU-KAM | Камчатский край | Kamchatka | 30 | 41 | Петропавловск-Камчатский | -
	RU-KHA | Хабаровский край | Khabarovsk | 08 | 27 | Хабаровск | -
	RU-KDA | Краснодарский край | Krasnodar | 03 | 23, 93, 123, 193 | Краснодар | Сочи, Новороссийск
	RU-KYA | Красноярский край | Krasnoyarsk | 04 | 24, 124 | Красноярск | -
	RU-PER | Пермский край | Perm | 57 | 59, 159 | Пермь | -
	RU-PRI | Приморский край | Primorsky | 05 | 25, 125 | Владивосток | Находка
	RU-STA | Ставропольский край | Stavropol | 07 | 26, 126 | Ставрополь | Пятигорск
	RU-ZAB | Забайкальский край | Zabaykalsky | 76 | 75 | Чита | -
	RU-AMU | Амурская область | Amur | 10 | 28 | Благовещенск | -
	RU-ARK | Архангельская область | Arkhangelsk | 11 | 29 | Архангельск | -
	RU-AST | Астраханская область | Astrakhan | 12 | 30 | Астрахань | -
	RU-BEL | Белгородская область | Belgorod | 14 | 31 | Белгород | -
	RU-BRY | Брянская область | Bryansk | 15 | 32 | Брянск | -
	RU-CHE | Челябинская область | Chelyabinsk | 75 | 74, 174, 774 | Челябинск | Магнитогорск
	RU-IRK | Иркутская область | Irkutsk | 25 | 38, 138 | Иркутск | -
	RU-IVA | Ивановская область | Ivanovo | 24 | 37 | Иваново | -
	RU-KGD | Калининградская область | Kaliningrad | 27 | 39 | Калининград | -
	RU-KLU | Калужская область | Kaluga | 29 | 40 | Калуга | -
	RU-KEM | Кемеровская область | Kemerovo | 32 | 42, 142 | Кемерово | Новокузнецк
	RU-KIR | Кировская область | Kirov | 33 | 43 | Киров | -
	RU-KOS | Костромская область | Kostroma | 34 | 44 | Кострома | -
	RU-KGN | Курганская область | Kurgan | 37 | 45 | Курган | -
	RU-KRS | Курская область | Kursk | 38 | 46 | Курск | -
	RU-LEN | Ленинградская область | Leningrad | 41 | 47, 147 | Гатчина | Выборг
	RU-LIP | Липецкая область | Lipetsk | 42 | 48 | Липецк | -
	RU-MAG | Магаданская область | Magadan | 44 | 49 | Магадан | -
	RU-MOS | Московская область | Moscow Oblast | 46 | 50, 90, 150, 190, 750, 790 | Красногорск | Подольск, Балашиха, Химки
	RU-MUR | Мурманская область | Murmansk | 47 | 51 | Мурманск | -
	RU-NIZ | Нижегородская область | Nizhny Novgorod | 22 | 52, 152 | Нижний Новгород | -
	RU-NGR | Новгородская область | Novgorod | 49 | 53 | Великий Новгород | -
	RU-NVS | Новосибирская область | Novosibirsk | 50 | 54, 154 | Новосибирск | -
	RU-OMS | Омская область | Omsk | 52 | 55 | Омск | -
	RU-ORE | Оренбургская область | Orenburg | 53 | 56, 156 | Оренбург | -
	RU-ORL | Орловская область | Oryol | 54 | 57 | Орёл | -
	RU-PNZ | Пензенская область | Penza | 56 | 58 | Пенза | -
	RU-PSK | Псковская область | Pskov | 58 | 60 | Псков | -
	RU-ROS | Ростовская область | Rostov | 60 | 61, 161, 761 | Ростов-на-Дону | -
	RU-RYA | Рязанская область | Ryazan | 61 | 62 | Рязань | -
	RU-SAK | Сахалинская область | Sakhalin | 64 | 65 | Южно-Сахалинск | -
	RU-SAM | Самарская область | Samara | 36 | 63, 163, 763 | Самара | Тольятти
	RU-SAR | Саратовская область | Saratov | 63 | 64, 164 | Саратов | -
	RU-SMO | Смоленская область | Smolensk | 66 | 67 | Смоленск | -
	RU-SVE | Свердловская область | Sverdlovsk | 65 | 66, 96, 196 | Екатеринбург | Нижний Тагил
	RU-TAM | Тамбовская область | Tambov | 68 | 68 | Тамбов | -
	RU-TOM | Томская область | Tomsk | 69 | 70 | Томск | -
	RU-TUL | Тульская область | Tula | 70 | 71 | Тула | -
	RU-TVE | Тверская область | Tver | 28 | 69 | Тверь | -
	RU-TYU | Тюменская область | Tyumen | 71 | 72 | Тюмень | -
	RU-ULY | Ульяновская область | Ulyanovsk | 73 | 73, 173 | Ульяновск | -
	RU-VLA | Владимирская область | Vladimir | 17 | 33 | Владимир | -
	RU-VGG | Волгоградская область | Volgograd | 18 | 34, 134 | Волгоград | -
	RU-VLG | Вологодская область | Vologda | 19 | 35 | Вологда | -
	RU-VOR | Воронежская область | Voronezh | 20 | 36, 136 | Воронеж | -
	RU-YAR | Ярославская область | Yaroslavl | 78 | 76 | Ярославль | -
	RU-MOW | Москва | Moscow | 45 | 77, 97, 99, 177, 197, 199, 777, 797, 799, 977 | Москва | -
	RU-SPE | Санкт-Петербург | Saint Petersburg | 40 | 78, 98, 178, 198 | Санкт-Петербург | -
	RU-YEV | Еврейская автономная область | Jewish Autonomous Oblast | 99 | 79 | Биробиджан | -
	RU-CHU | Чукотский автономный округ | Chukotka | 77 | 87 | Анадырь | -
	RU-KHM | Ханты-Мансийский автономный округ — Югра | Khanty-Mansi | 71 | 86, 186 | Ханты-Мансийск | Сургут
	RU-NEN | Ненецкий автономный округ | Nenets | 11 | 83 | Нарьян-Мар | -
	RU-YAN | Ямало-Ненецкий автономный округ | Yamalo-Nenets | 71 | 89 | Салехард | Новый Уренгой
`;

export { meta, columns, sep, rows };
