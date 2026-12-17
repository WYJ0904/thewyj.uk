import {readFileSync} from 'node:fs';
import {readAssetRelease} from '../scripts/release_contract.mjs';

export const ASSET_RELEASE = readAssetRelease(readFileSync(new URL('../js/core/config.js', import.meta.url), 'utf8'));
