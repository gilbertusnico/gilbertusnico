// Builds Gilbertus-Nico-Resume.pdf from resume/resume.html, with the site's fonts embedded.
//
// Needs Playwright (with Chromium) and the fonts from npm:
//   npm i --prefix /tmp/resume-fonts @fontsource/instrument-serif@5.1.0 \
//     @fontsource/instrument-sans@5.1.0 @fontsource/jetbrains-mono@5.1.1
// Then, from the repository root:
//   node resume/build.cjs /tmp/resume-fonts/node_modules
//
// The PDF must stay one A4 page: the script prints the page count and fails otherwise.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const fontsDir = process.argv[2];
if (!fontsDir) { console.error('usage: node resume/build.cjs <path to node_modules with @fontsource fonts>'); process.exit(1); }
const out = path.join(root, 'Gilbertus-Nico-Resume.pdf');

const font = p => fs.readFileSync(path.join(fontsDir, '@fontsource', p)).toString('base64');
const fontCSS = `
@font-face{font-family:'Instrument Serif';src:url(data:font/woff2;base64,${font('instrument-serif/files/instrument-serif-latin-400-normal.woff2')})}
@font-face{font-family:'Instrument Serif';font-style:italic;src:url(data:font/woff2;base64,${font('instrument-serif/files/instrument-serif-latin-400-italic.woff2')})}
@font-face{font-family:'Instrument Sans';font-weight:400;src:url(data:font/woff2;base64,${font('instrument-sans/files/instrument-sans-latin-400-normal.woff2')})}
@font-face{font-family:'Instrument Sans';font-weight:500;src:url(data:font/woff2;base64,${font('instrument-sans/files/instrument-sans-latin-500-normal.woff2')})}
@font-face{font-family:'JetBrains Mono';src:url(data:font/woff2;base64,${font('jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2')})}`;

(async () => {
  // the logo is the favicon's mark
  const mark = fs.readFileSync(path.join(root, 'favicon.svg'), 'utf8').replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const html = fs.readFileSync(path.join(__dirname, 'resume.html'), 'utf8')
    .replace('<!--MARK-->', mark)
    .replace('</style>', fontCSS + '\n</style>');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true });
  await browser.close();
  const pages = (fs.readFileSync(out, 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  console.log(`wrote ${path.relative(root, out)}: ${pages} page(s)`);
  if (pages !== 1) process.exit(2);
})();
