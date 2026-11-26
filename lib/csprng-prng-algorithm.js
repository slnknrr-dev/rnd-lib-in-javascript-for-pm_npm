//CSPRNG: crypto.getRandomValues, not reproducible (no seed)
const words = 0;
const seedable = false;
const MAX_BATCH = 16384; //getRandomValues limit: 65536 bytes

const fill = (s, out) => {
	crypto.getRandomValues(out);
};

export { words, seedable, fill, MAX_BATCH };
