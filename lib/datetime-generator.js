//-------------------
// dates: RFC 3339 / ISO 8601 text, calendar helpers (UTC)
//-------------------

const DAY = 864e5;

const _err = msg => { throw new RangeError(msg) };

const p2 = n => String(n).padStart(2, '0');

const year = d => String(d.getUTCFullYear()).padStart(4, '0');
const ymd = d => `${year(d)}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;

const jan1 = y => {
	const d = new Date(0);
	d.setUTCFullYear(y, 0, 1);
	return d.getTime();
};

//number (ms) / date string / Date
const toMs = x => {
	const ms = typeof x == 'number' ? x : +new Date(x);
	return Number.isFinite(ms) ? ms : _err(`Invalid date: ${x}`);
};

const day = ms => Math.floor(ms / DAY) * DAY;

const addYears = (ms, y) => {
	const d = new Date(ms);
	d.setUTCFullYear(d.getUTCFullYear() + y);
	return d.getTime();
};

const ageAt = (birth, at) => {
	const b = new Date(birth), a = new Date(at);
	let y = a.getUTCFullYear() - b.getUTCFullYear();
	if (a.getUTCMonth() < b.getUTCMonth() || a.getUTCMonth() == b.getUTCMonth() && a.getUTCDate() < b.getUTCDate()) --y;
	return y;
};

//RFC 3339: offset in minutes, null -> 'Z'
const datetime = (ms, off, withMs) => {
	const d = new Date(ms + (off ?? 0) * 60000);
	const a = Math.abs(off ?? 0);

	return `${ymd(d)}T${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())}`
		+ (withMs ? '.' + String(d.getUTCMilliseconds()).padStart(3, '0') : '')
		+ (off == null ? 'Z' : (off < 0 ? '-' : '+') + p2(Math.floor(a / 60)) + ':' + p2(a % 60));
};

//ISO 8601 ordinal 'YYYY-DDD'
const ordinal = ms => {
	const d = new Date(ms);
	return `${year(d)}-${String(Math.floor((ms - jan1(d.getUTCFullYear())) / DAY) + 1).padStart(3, '0')}`;
};

//ISO 8601 week date 'YYYY-Www-D'
const week = ms => {
	const d = new Date(ms);
	const dn = (d.getUTCDay() + 6) % 7 + 1;
	const th = day(ms) + (4 - dn) * DAY;
	const td = new Date(th);
	const wk = Math.floor((th - jan1(td.getUTCFullYear())) / DAY / 7) + 1;
	return `${year(td)}-W${p2(wk)}-${dn}`;
};

//'YYMMDD' from 6 digits or any date
const yymmdd = d => {
	const s = String(d);
	return /^\d{6}$/.test(s) ? s : ymd(new Date(toMs(s))).slice(2).replace(/-/g, '');
};

export { DAY, p2, year, ymd, jan1, toMs, day, addYears, ageAt, datetime, ordinal, week, yymmdd };
