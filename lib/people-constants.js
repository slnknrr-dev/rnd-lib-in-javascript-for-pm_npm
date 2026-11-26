//people: genders, age groups, education levels, street suffixes
const GENDERS = ['male', 'female'];

const AGES = {
	any: [0, 95], adult: [18, 80], minor: [0, 17], child: [0, 12], teen: [13, 17], senior: [65, 95],
};

//[level, min age, weight]
const EDUCATION = [
	['secondary', 18, 3], ['vocational', 18, 2], ['bachelor', 21, 3], ['master', 23, 2], ['doctorate', 26, 1],
];

const STREET_SUFFIX = ['Street', 'Avenue', 'Road', 'Lane', 'Drive', 'Way', 'Boulevard', 'Court', 'Place'];

export { GENDERS, AGES, EDUCATION, STREET_SUFFIX };
