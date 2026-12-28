import { boot, G, save } from './engine.js';
import h1 from './h1.js';
import h2 from './h2.js';
import h3 from './h3.js';
import h4 from './h4.js';
boot([h1, h2, h3, h4]);
window.__g = { G, save };
