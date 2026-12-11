// Writes public/favicon.svg: the impossible machine, static, from src/lib/gears.ts.
// Run with: node --experimental-strip-types scripts/favicon.mjs
import { writeFileSync } from 'node:fs';
const { machine } = await import('../src/lib/gears.ts');
const { gears, viewBox } = machine();
const body = gears
  .map((g) => `<path transform="translate(${g.cx.toFixed(3)} ${g.cy.toFixed(3)})" fill-rule="evenodd" d="${g.d}"/>`)
  .join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><style>path{fill:#0a0a0a}@media (prefers-color-scheme:dark){path{fill:#fff}}</style>${body}</svg>\n`;
writeFileSync(new URL('../public/favicon.svg', import.meta.url), svg);
console.log('wrote public/favicon.svg', svg.length, 'bytes');
