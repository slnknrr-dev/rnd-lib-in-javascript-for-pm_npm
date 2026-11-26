//@slnknrr/rnd-im entry: default rndim, { prng }
//everything else is public only by the explicit path '@slnknrr/rnd-im/lib'
import rndim from './rndim-lib.js';
import { prng } from './lib/prng-lib.js';

export default rndim;
export { prng };
