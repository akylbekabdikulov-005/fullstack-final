// Generates placeholder key art / screenshots (SVG) for the sample catalog.
// Replace with real screenshots: put your PNG/JPG files in a folder and run `node media.mjs optimize`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2] ?? 'sample-src';

function art({ title, sub, hue, variant }) {
  const bars = Array.from({ length: 9 }, (_, i) => {
    const x = 120 + i * 190 + (variant % 3) * 20;
    const h = 220 + ((i * 97 + variant * 53) % 380);
    return `<rect x="${x}" y="${1080 - h}" width="120" height="${h}" fill="hsl(${hue} 35% ${10 + (i % 3) * 4}%)"/>`;
  }).join('');
  const lights = Array.from({ length: 14 }, (_, i) => {
    const x = 90 + ((i * 151 + variant * 37) % 1740);
    const y = 120 + ((i * 89 + variant * 61) % 520);
    return `<circle cx="${x}" cy="${y}" r="${6 + (i % 4) * 3}" fill="hsl(${hue + 10} 95% 62%)" opacity=".85"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${hue} 55% 22%)"/><stop offset="1" stop-color="hsl(${hue} 40% 6%)"/></linearGradient>
<radialGradient id="r" cx=".72" cy=".28" r=".6"><stop offset="0" stop-color="hsl(${hue + 8} 100% 60%)" stop-opacity=".55"/><stop offset="1" stop-color="hsl(${hue} 100% 50%)" stop-opacity="0"/></radialGradient></defs>
<rect width="1920" height="1080" fill="url(#g)"/><rect width="1920" height="1080" fill="url(#r)"/>${lights}${bars}
<text x="96" y="190" font-family="system-ui,Segoe UI,Arial" font-size="104" font-weight="700" fill="#fff" fill-opacity=".92">${title}</text>
<text x="100" y="250" font-family="system-ui,Segoe UI,Arial" font-size="40" fill="#fff" fill-opacity=".7">${sub}</text></svg>`;
}

const put = (dir, name, svg) => {
  mkdirSync(join(out, dir), { recursive: true });
  writeFileSync(join(out, dir, `${name}.svg`), svg);
};

put('my-game', 'cover', art({ title: 'MY GAME', sub: 'Your tagline here', hue: 262, variant: 0 }));
put('my-game', 'shot-1', art({ title: 'Screenshot 1', sub: 'Replace with a real one', hue: 230, variant: 1 }));
put('my-game', 'shot-2', art({ title: 'Screenshot 2', sub: 'Replace with a real one', hue: 170, variant: 2 }));
put('my-game', 'shot-3', art({ title: 'Screenshot 3', sub: 'Replace with a real one', hue: 20, variant: 3 }));
put('poster', 'trailer-poster', art({ title: 'MY GAME', sub: 'Trailer', hue: 262, variant: 4 }));
console.log('SVG placeholders written to', out);
