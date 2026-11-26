//-------------------
// datasets: human-readable rows in the source, columnar Uint16Array form on first use
//-------------------
// dataset module: { meta, columns, rows, sep? }
//   sep missing: rows are whitespace separated words, chunked by columns.length
//   sep '|':     one row per line, fields split by '|'

import { gen, limit, drawU } from '@slnknrr/rnd-im/lib';

const _rows = new WeakMap();
const _cols = new WeakMap();

//rows: array of arrays of strings
const rows = ds => {
	let r = _rows.get(ds);
	if (r) return r;

	const n = ds.columns.length;

	if (ds.sep) {
		r = ds.rows.split('\n').map(l => l.trim()).filter(Boolean).map(l => l.split(ds.sep).map(x => x.trim()));
	} else {
		const w = ds.rows.trim() ? ds.rows.trim().split(/\s+/) : []; //empty dataset (e.g. OUI not generated yet)
		r = [];
		for (let i = 0; i < w.length; i += n) r.push(w.slice(i, i + n));
	}

	for (const row of r)
		if (row.length != n) throw new Error(`Dataset ${ds.meta.title}: row has ${row.length} fields, expected ${n}: ${row.join(' ')}`);

	_rows.set(ds, r);
	return r;
};

//records: array of { column: value }
const records = ds => rows(ds).map(row => Object.fromEntries(ds.columns.map((c, i) => [c, row[i]])));

class Column {
	constructor(list) {
		this.list = list;
		this.count = list.length;
		this.off = new Uint32Array(list.length + 1);

		let total = 0;
		list.forEach((s, i) => { this.off[i] = total; total += s.length });
		this.off[list.length] = total;

		this.bytes = new Uint16Array(total);
		let at = 0;
		for (const s of list) for (let i = 0; i < s.length; ++i) this.bytes[at++] = s.charCodeAt(i);

		this.max = Math.max(0, ...list.map(s => s.length)); //code units, worst case for buffers
		this.L = limit(Math.max(1, list.length), 'safe', 'column');
	}

	//uniform value gen, written into the sink straight from the column buffer
	gen() {
		const { bytes, off, L, list } = this;
		const index = r => drawU(r._p, L.N, L.b, L.pow);

		return gen(r => list[index(r)], {
			width: this.max,
			fixed: list.every(s => s.length == this.max),
			safe: !list.some(s => /["\\\u0000-\u001f]/.test(s)),
			write(sink, r) {
				const i = index(r), a = off[i], b = off[i + 1];
				sink.need(b - a);
				sink.buf.set(bytes.subarray(a, b), sink.at);
				sink.at += b - a;
			},
		});
	}
}

//column of a dataset (optionally filtered rows)
const column = (ds, name, filter = null) => {
	const i = ds.columns.indexOf(name);
	if (i < 0) throw new RangeError(`Dataset ${ds.meta.title} has no column ${name}`);

	if (filter) return new Column(rows(ds).filter(filter).map(r => r[i]));

	let m = _cols.get(ds);
	if (!m) _cols.set(ds, m = new Map());
	let c = m.get(name);
	if (!c) m.set(name, c = new Column(rows(ds).map(r => r[i])));
	return c;
};

export { rows, records, column, Column };
