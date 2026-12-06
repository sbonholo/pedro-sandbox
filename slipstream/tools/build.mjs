// Builds the game into ONE self-contained file: index.html (doctype, styles, fonts, Three.js and
// all game code inlined; nothing loads from the network). Also writes dist/artifact.html, the
// same page without <!doctype>/<html>/<head>/<body>, which is what the Claude Artifact host wants.
// Run: node tools/build.mjs [--entry src/other.js --out dist/other.html]
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const entry = arg('--entry', 'src/main.js');
const out = arg('--out', 'index.html');
const minify = !process.argv.includes('--dev');

const res = await build({
  entryPoints: [entry], bundle: true, format: 'iife', write: false, minify, target: 'es2020',
  legalComments: 'none', charset: 'utf8',
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

// fonts: latin subsets only, inlined as base64
const font = (pkg, file, family, weight) => {
  const b = readFileSync(`node_modules/@fontsource/${pkg}/files/${file}`).toString('base64');
  return `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${b}) format("woff2");}`;
};
const fonts = [
  font('saira-condensed', 'saira-condensed-latin-500-normal.woff2', 'Saira Condensed', 500),
  font('saira-condensed', 'saira-condensed-latin-700-normal.woff2', 'Saira Condensed', 700),
  font('saira-condensed', 'saira-condensed-latin-800-normal.woff2', 'Saira Condensed', 800),
  font('chakra-petch', 'chakra-petch-latin-500-normal.woff2', 'Chakra Petch', 500),
  font('chakra-petch', 'chakra-petch-latin-700-normal.woff2', 'Chakra Petch', 700),
].join('\n');

const tpl = readFileSync('src/index.html', 'utf8');
const css = readFileSync('src/ui/style.css', 'utf8');
const html = tpl
  .replace('/*FONTS*/', () => fonts)
  .replace('/*STYLE*/', () => css)
  .replace('/*SCRIPT*/', () => js);
writeFileSync(out, html);

// Artifact version: strip the outer document tags, keep everything else.
const head = html.slice(html.indexOf('<head>') + 6, html.indexOf('</head>'))
  .replace(/<meta charset[^>]*>\s*/, '').replace(/<meta name="viewport"[^>]*>\s*/, '');
const body = html.slice(html.indexOf('<body>') + 6, html.lastIndexOf('</body>'));
mkdirSync('dist', { recursive: true });
if (out === 'index.html') writeFileSync('dist/artifact.html', head.trim() + '\n' + body.trim() + '\n');
console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB (script ${(js.length / 1024).toFixed(0)} KB)`);
