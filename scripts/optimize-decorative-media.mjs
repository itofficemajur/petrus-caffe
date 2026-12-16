import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

import sharp from 'sharp';

const [emblemSource, textureSource] = process.argv.slice(2);
if (!emblemSource || !textureSource) {
  throw new Error(
    'Provide the original SVG and original WebP paths; never recompress an optimized texture',
  );
}
const svg = await readFile(emblemSource, 'utf8');
const matches = [...svg.matchAll(/data:image\/png;base64,([A-Za-z0-9+/=\r\n]+)/g)];
if (matches.length !== 1) {
  throw new Error('Expected exactly one embedded source PNG');
}
const png = Buffer.from(matches[0][1], 'base64');
const webp = await sharp(png).webp({ lossless: true, exact: true, effort: 6 }).toBuffer();
const originalPixels = await sharp(png).ensureAlpha().raw().toBuffer();
const convertedPixels = await sharp(webp).ensureAlpha().raw().toBuffer();
if (!originalPixels.equals(convertedPixels)) {
  throw new Error('Embedded RGBA pixels changed');
}
const uri = 'data:image/webp;base64,' + webp.toString('base64');
const updated = svg.replace(matches[0][0], uri);
if (svg.replace(matches[0][0], 'RASTER') !== updated.replace(uri, 'RASTER')) {
  throw new Error('SVG structure changed');
}
const texture = await readFile(textureSource);
const metadata = await sharp(texture).metadata();
const lighter = await sharp(texture).webp({ quality: 60, effort: 6 }).toBuffer();
const encodedMetadata = await sharp(lighter).metadata();
if (metadata.width !== encodedMetadata.width || metadata.height !== encodedMetadata.height) {
  throw new Error('Texture dimensions changed');
}
await writeFile('public/images/home/petrus-emblem.svg', updated);
await writeFile('public/images/home/Marble-Seamless-Texture.webp', lighter);
console.log(
  JSON.stringify(
    {
      emblem: {
        pngBytes: png.length,
        webpBytes: webp.length,
        rgbaEqual: true,
        rgbaSha256: createHash('sha256').update(originalPixels).digest('hex'),
        svgStructureEqual: true,
        beforeGzipBytes: gzipSync(svg).length,
        afterGzipBytes: gzipSync(updated).length,
      },
      texture: {
        beforeBytes: texture.length,
        afterBytes: lighter.length,
        width: metadata.width,
        height: metadata.height,
      },
    },
    null,
    2,
  ),
);
