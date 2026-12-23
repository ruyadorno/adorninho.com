/*
 * Photographs tools/share.html into site/img/share.jpg, the picture of a link to the site.
 *
 *     node tools/share.cjs <the logo, as SVG or PNG>
 *
 * Needs Playwright with its Chromium.
 */
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

(async () => {
  const logo = pathToFileURL(path.resolve(process.argv[2])).href;
  const page = fs.readFileSync(path.join(__dirname, 'share.html'), 'utf8').replace('LOGO', logo);
  const filled = path.join(__dirname, '.share.html');
  fs.writeFileSync(filled, page);
  const browser = await chromium.launch();
  try {
    const tab = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    await tab.goto(pathToFileURL(filled).href);
    await tab.evaluate(() => document.fonts.ready);
    // A JPEG, because chats are slow to show a heavy preview and this one is all gradients.
    await tab.screenshot({ path: path.join(__dirname, '..', 'site', 'img', 'share.jpg'), type: 'jpeg', quality: 88 });
  } finally {
    await browser.close();
    fs.unlinkSync(filled);
  }
})();
