import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const root = createRequire(import.meta.url);
const overrides = root('../../package.json').overrides.miniflare;
const wrangler = createRequire(root.resolve('wrangler/package.json'));
assert.equal(wrangler.resolve('miniflare'), root.resolve('miniflare'));
const fromMiniflare = createRequire(root.resolve('miniflare'));
const sharp = fromMiniflare('sharp');
assert.equal(sharp.versions.sharp, overrides.sharp);
assert.equal(fromMiniflare('undici/package.json').version, overrides.undici);
assert.equal(fromMiniflare('ws/package.json').version, overrides.ws);

// Exercise both native decoder paths on trusted, in-memory input.
const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8"/></svg>');
const avif = await sharp(svg).avif().toBuffer();
const { info } = await sharp(avif).png().toBuffer({ resolveWithObject: true });
assert.deepEqual([info.width, info.height, info.format], [8, 8, 'png']);
console.log(process.platform, process.arch, overrides, sharp.versions.rsvg, sharp.versions.heif);
