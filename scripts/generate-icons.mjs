import { writeFile } from 'node:fs/promises';

import sharp from 'sharp';

const source = 'public/images/home/Petrus-favicon-400x400.png';
const sizes = [16, 32, 48, 96, 192, 512];

for (const size of sizes) {
  await sharp(source).resize(size, size).png().toFile(`public/favicon-${size}x${size}.png`);
}

await sharp(source)
  .resize(180, 180)
  .flatten({ background: 'black' })
  .png()
  .toFile('public/apple-touch-icon.png');

// ICO directory entries point to PNG payloads, supported by modern browsers.
const frames = await Promise.all(
  [16, 32, 48].map((size) => sharp(source).resize(size, size).png().toBuffer()),
);
const directory = Buffer.alloc(6 + frames.length * 16);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(frames.length, 4);
let offset = directory.length;
for (const [index, frame] of frames.entries()) {
  const entry = 6 + index * 16;
  const size = [16, 32, 48][index];
  directory[entry] = size;
  directory[entry + 1] = size;
  directory.writeUInt16LE(1, entry + 4);
  directory.writeUInt16LE(32, entry + 6);
  directory.writeUInt32LE(frame.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  offset += frame.length;
}
await writeFile('public/favicon.ico', Buffer.concat([directory, ...frames]));
