// Development only: render scripts/app-icon.html to the packaged app/icon.png (256 x 256 RGBA).
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const root = new URL('../', import.meta.url);
const font = readFileSync(new URL('app/assets/manrope.woff2', root)).toString('base64');
const html = readFileSync(new URL('scripts/app-icon.html', root), 'utf8')
  .replace('MANROPE_URL', 'data:font/woff2;base64,' + font);
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 256, height: 256 }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const loaded = await page.evaluate(() => document.fonts.check('700 38px Manrope'));
  if (!loaded) throw Error('Manrope did not load; icon not written.');
  const width = await page.locator('.name').evaluate(e => e.getBoundingClientRect().width);
  if (width > 232) throw Error('Title is too wide for the icon: ' + width + 'px');
  await page.screenshot({ path: new URL('app/icon.png', root).pathname, omitBackground: true, clip: { x: 0, y: 0, width: 256, height: 256 } });
  console.log('Wrote app/icon.png; title width ' + Math.round(width) + 'px');
} finally {
  await browser.close();
}
