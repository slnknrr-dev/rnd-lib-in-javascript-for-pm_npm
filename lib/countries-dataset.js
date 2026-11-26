//countries with data formats (references ISO 3166-1 by alpha2)
//pattern chars: # digit, N 2-9, A letter, C letter or digit, other - literal
//US / CA phones: fictional 555-01xx range; other countries have no fictional ranges (numbers may be real)
const meta = {
	title: 'Countries: region, calling code, postcode / phone / passport formats, cities',
	standard: 'ITU-T E.164 calling codes, national postcode formats',
	source: 'curated list (29 countries)',
	actual: '2026-11-12'
};

const columns = ['name', 'alpha2', 'region', 'code', 'postcode', 'phone', 'passport', 'cities'];

const sep = '|';

const rows = `
	Germany | DE | europe | 49 | ##### | 15# ######## | CCCCCCCCC | Berlin, Hamburg, Munich, Cologne, Frankfurt, Stuttgart
	France | FR | europe | 33 | ##### | 6 ## ## ## ## | ##AA##### | Paris, Marseille, Lyon, Toulouse, Nice, Nantes
	United Kingdom | GB | europe | 44 | AA## #AA | 7### ###### | ######### | London, Manchester, Birmingham, Leeds, Glasgow, Liverpool
	Spain | ES | europe | 34 | ##### | 6## ### ### | AAA###### | Madrid, Barcelona, Valencia, Seville, Zaragoza, Malaga
	Italy | IT | europe | 39 | ##### | 3## ### #### | AA####### | Rome, Milan, Naples, Turin, Palermo, Bologna
	Netherlands | NL | europe | 31 | #### AA | 6 ######## | AACCCCCC# | Amsterdam, Rotterdam, The Hague, Utrecht, Eindhoven
	Poland | PL | europe | 48 | ##-### | ### ### ### | AA####### | Warsaw, Krakow, Lodz, Wroclaw, Poznan, Gdansk
	Sweden | SE | europe | 46 | ### ## | 7# ### ## ## | ######## | Stockholm, Gothenburg, Malmo, Uppsala
	Ireland | IE | europe | 353 | A## CCCC | 8# ### #### | AA####### | Dublin, Cork, Limerick, Galway
	Portugal | PT | europe | 351 | ####-### | 9## ### ### | A###### | Lisbon, Porto, Braga, Coimbra
	United States | US | north-america | 1 | ##### | N##-555-01## | A######## | New York, Los Angeles, Chicago, Houston, Phoenix, Philadelphia, San Antonio, San Diego, Dallas, Austin
	Canada | CA | north-america | 1 | A#A #A# | N##-555-01## | AA###### | Toronto, Montreal, Vancouver, Calgary, Ottawa, Edmonton
	Mexico | MX | north-america | 52 | ##### | ## #### #### | A######## | Mexico City, Guadalajara, Monterrey, Puebla, Tijuana
	Brazil | BR | south-america | 55 | #####-### | ## 9#### #### | AA###### | Sao Paulo, Rio de Janeiro, Brasilia, Salvador, Fortaleza
	Argentina | AR | south-america | 54 | A####AAA | 9 ## #### #### | AAA###### | Buenos Aires, Cordoba, Rosario, Mendoza
	Chile | CL | south-america | 56 | ####### | 9 #### #### | A######## | Santiago, Valparaiso, Concepcion
	Japan | JP | asia | 81 | ###-#### | 90 #### #### | AA####### | Tokyo, Osaka, Yokohama, Nagoya, Sapporo, Kyoto
	India | IN | asia | 91 | ###### | 9#### ##### | A####### | Mumbai, Delhi, Bengaluru, Hyderabad, Chennai, Kolkata
	China | CN | asia | 86 | ###### | 1## #### #### | A######## | Beijing, Shanghai, Guangzhou, Shenzhen, Chengdu
	South Korea | KR | asia | 82 | ##### | 10 #### #### | A######## | Seoul, Busan, Incheon, Daegu
	Singapore | SG | asia | 65 | ###### | 9### #### | A#######A | Singapore
	Australia | AU | oceania | 61 | #### | 4## ### ### | A####### | Sydney, Melbourne, Brisbane, Perth, Adelaide
	New Zealand | NZ | oceania | 64 | #### | 2# ### #### | AA###### | Auckland, Wellington, Christchurch, Hamilton
	South Africa | ZA | africa | 27 | #### | 8# ### #### | A######## | Johannesburg, Cape Town, Durban, Pretoria
	Nigeria | NG | africa | 234 | ###### | 80# ### #### | A######## | Lagos, Abuja, Kano, Ibadan
	Egypt | EG | africa | 20 | ##### | 10 #### #### | A######## | Cairo, Alexandria, Giza
	Kenya | KE | africa | 254 | ##### | 7## ###### | AK####### | Nairobi, Mombasa, Kisumu
	Russia | RU | europe | 7 | ###### | 9## ###-##-## | ######### | Moscow, Saint Petersburg, Novosibirsk, Yekaterinburg, Kazan, Nizhny Novgorod
	Georgia | GE | asia | 995 | #### | 5## ## ## ## | ##AA##### | Tbilisi, Batumi, Kutaisi, Rustavi, Zugdidi, Gori
`;

export { meta, columns, sep, rows };
