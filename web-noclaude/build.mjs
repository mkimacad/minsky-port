// Bundles src/ into one self-contained page, minsky-web.html.  Usage: npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const js = (await build({ entryPoints: ['src/app.js'], bundle: true, format: 'iife', target: 'es2022', charset: 'utf8', write: false, legalComments: 'none' })).outputFiles[0].text.replace(/<\/(script)/gi, '<\\/$1');
const css = readFileSync('src/fonts.css', 'utf8').replace(/url\(\.\.\/(fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync(f).toString('base64')})`) + readFileSync('src/app.css', 'utf8');
const note = '<!-- Minsky web, a browser port of Minsky by Steve Keen and Russell Standish. Copyright 2026 Minseong Kim. Free software under the GNU GPL, version 3 or later. The source is in src/ of the package this came in. -->';
const page = readFileSync('src/index.html', 'utf8').replace(/<link rel="stylesheet" href="fonts.css">\s*<link rel="stylesheet" href="app.css">/, () => `<style>${css}</style>`).replace(/<script type="module" src="app.js"><\/script>/, () => `<script>${js}</script>`).replace('<head>', () => `<head>\n${note}`);
if (/src="app\.js"|href="(app|fonts)\.css"/.test(page)) throw Error('index.html changed: something was not inlined');
writeFileSync('minsky-web.html', page); console.log(`minsky-web.html, ${Math.round(page.length / 1024)} KB`);
