// Builds k-lani-code.mjs: one ES module with the stylesheet inlined.
// Monaco, TypeScript and AssemblyScript are not bundled. The installation
// guide names them as parts that come straight from npm.
import { readFile, writeFile } from 'node:fs/promises';
const dir = new URL('./', import.meta.url);
const css = await readFile(new URL('src/code.css', dir), 'utf8');
const js = await readFile(new URL('src/code.js', dir), 'utf8');
const out = js.replace("'__CSS__'", JSON.stringify(css.replace(/\s*\n\s*/g, ' ')));
if (out === js) throw Error('CSS placeholder missing');
await writeFile(new URL('k-lani-code.mjs', dir), out);
console.log('k-lani-code.mjs', out.length, 'bytes');
