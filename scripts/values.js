//npm run values: regenerate dataset blocks in VALUES_RND.md
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { apply } from './values-lib.js';

const file = fileURLToPath(new URL('../VALUES_RND.md', import.meta.url));
const { text, changed } = apply(readFileSync(file, 'utf8'));

if (changed.length) writeFileSync(file, text);
console.log(changed.length ? `updated: ${changed.join(', ')}` : 'up to date');
