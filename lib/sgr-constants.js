//ECMA-48 / ANSI X3.64 SGR parameters
const _range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

const SGR_FG = [..._range(30, 37), ..._range(90, 97)];
const SGR_BG = [..._range(40, 47), ..._range(100, 107)];
const SGR_STYLE = [1, 2, 3, 4, 5, 7, 9];

export { SGR_FG, SGR_BG, SGR_STYLE };
