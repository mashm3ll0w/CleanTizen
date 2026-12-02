// Development only: render scripts/app-icon.svg to the packaged app/icon.png (512 x 512).
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const root = new URL('../', import.meta.url);
const svg = readFileSync(new URL('scripts/app-icon.svg', root), 'utf8');
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
  await page.setContent('<!DOCTYPE html><style>html,body{margin:0;background:#000}svg{display:block}</style>' + svg);
  await page.screenshot({ path: new URL('app/icon.png', root).pathname, clip: { x: 0, y: 0, width: 512, height: 512 } });
  console.log('Wrote app/icon.png');
} finally {
  await browser.close();
}
