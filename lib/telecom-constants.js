//ITU-T E.212 mobile country codes (MCC) for the countries of countries-dataset.js; MNC length 2, except listed
const MCC = {
	RU: '250', GE: '282', US: '310', CA: '302', MX: '334', DE: '262', FR: '208', GB: '234', ES: '214', IT: '222',
	NL: '204', PL: '260', SE: '240', IE: '272', PT: '268', BR: '724', AR: '722', CL: '730', JP: '440', IN: '404',
	CN: '460', KR: '450', SG: '525', AU: '505', NZ: '530', ZA: '655', NG: '621', EG: '602', KE: '639',
};

const MNC3 = new Set(['US', 'CA', 'MX', 'IN']);

//UPU S10 service indicators: R registered, E EMS, C parcel, L / V / U other letter-post
const S10_SERVICE = ['RA', 'RB', 'RR', 'EA', 'EE', 'CP', 'CA', 'LA', 'UA'];

export { MCC, MNC3, S10_SERVICE };
