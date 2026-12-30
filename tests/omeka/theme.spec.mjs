// The page block in a running Omeka S, in the theme of islam.zmo.de and in the one Omeka ships. `npm run lint:theme`
// reads the stylesheet; this looks at the page: whether the theme's own rules leave the block its colours, whether the
// site's switch between light and dark reaches the room, whether the masthead covers it.
//
//     OMEKA_PATH=… OMEKA_DB_USER=… OMEKA_DB_NAME=… npm run test:theme     installs Omeka, as render.php does
//     OMEKA_URL=http://127.0.0.1:8098 npm run test:theme                  on the sites that render.php --serve keeps up
//
// IWAC-theme must be in themes/ (.github/scripts/fetch-iwac-theme.sh).
import fs from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const HERE = '/s/westafrica/page/room', ELSEWHERE = '/s/elsewhere/page/room', LIGHTS = ['light', 'dark'];
const tokens = JSON.parse(fs.readFileSync(new URL('../../tokens.json', import.meta.url), 'utf8'));
/** A colour of the theme as a browser writes it. */
const rgb = (light, token) => `rgb(${tokens[light][token].match(/[\da-f]{2}/gi).map((x) => parseInt(x, 16)).join(', ')})`;

const part = (page, name) => page.locator(`.iwac-reading-room__${name}`);
/** The room opens as a list: these tests look at the page around it, not at the drawing. */
const asList = (page) => page.addInitScript(() => localStorage.setItem('iwac-reading-rooms-liste', 'true'));
const problems = async (page) => (await new AxeBuilder({ page }).include('.iwac-reading-room').analyze()).violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`);
/** What of the block does not have the theme's value: [part, property, token, the property that takes the token if it is another]. */
const astray = (page, rows) => page.evaluate((rows) => rows.map(([name, property, token, whole = property]) => {
  if (!getComputedStyle(document.body).getPropertyValue(token)) return `the theme has no ${token}`;
  const model = document.body.appendChild(document.createElement('i'));
  model.style.setProperty(whole, `var(${token})`);
  const [is, should] = [document.querySelector(`.iwac-reading-room__${name}`), model].map((e) => getComputedStyle(e).getPropertyValue(property));
  model.remove();
  return is === should ? '' : `${name}, ${property}: ${is} instead of ${token}, ${should}`;
}).filter(Boolean), rows);

const WORN = [
  ['heading', 'color', '--ink-strong'], ['heading', 'font-family', '--font-headings'], ['heading', 'font-size', '--text-lg'],
  ['stage', 'border-top-color', '--border-strong'], ['stage', 'background-color', '--surface-sunken'],
  ['card', 'background-color', '--surface'], ['card', 'border-top-color', '--border-strong'],
  ['place', 'color', '--ink-strong'], ['place', 'font-family', '--font-headings'], ['place', 'font-size', '--text-xl'],
  ['teaser', 'color', '--ink'], ['teaser', 'font-family', '--font-body'], ['teaser', 'font-size', '--text-base'],
  ['summary', 'color', '--ink'], ['summary', 'font-size', '--text-sm'],
  ['enter', 'background-color', '--primary'], ['enter', 'color', '--ink-on-primary'], ['enter', 'font-family', '--font-body'], ['enter', 'font-size', '--text-sm'],
  ['list', 'color', '--primary'], ['list', 'font-family', '--font-body'], ['list', 'font-size', '--text-sm'],
  ['note', 'color', '--ink-light'], ['note', 'font-size', '--text-xs'],
];

for (const light of LIGHTS) {
  test(`${light}: the block has the theme's colours, faces and sizes`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: light, reducedMotion: 'reduce' });
    await page.goto(HERE);
    await expect(page.locator('body')).toHaveAttribute('data-theme', light);
    expect(await astray(page, WORN)).toEqual([]);
    expect(await problems(page)).toEqual([]);
    await part(page, 'enter').hover();
    await expect.poll(() => astray(page, [['enter', 'background-color', '--primary-hover'], ['enter', 'color', '--ink-on-primary']])).toEqual([]);
    await part(page, 'list').hover();
    await expect.poll(() => astray(page, [['list', 'color', '--primary-hover']])).toEqual([]);
    // At the keyboard, the theme's outline.
    await part(page, 'enter').focus();
    await page.keyboard.press('Tab');
    await expect(part(page, 'list')).toBeFocused();
    expect(await astray(page, ['outline-color', 'outline-style', 'outline-width'].map((p) => ['list', p, '--focus-outline', 'outline']))).toEqual([]);
    await expect(part(page, 'list')).toHaveCSS('outline-offset', '2px');
  });
}

test('its title opens a section as the others of the page: one rule above it, not two', async ({ page }) => {
  const rules = () => part(page, 'heading').evaluate((title) => [title.closest('.block'), title].map((e) => parseFloat(getComputedStyle(e).borderTopWidth)));
  await page.goto(HERE);
  expect(await rules(), 'the section has its own').toEqual([2, 0]);
  await page.goto(ELSEWHERE);
  expect(await rules(), 'in a theme that draws none').toEqual([0, 2]);
});

test('the light of the site is the light of the room', async ({ page }) => {
  await asList(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(HERE);
  const [day, evening] = ['day', 'evening'].map((x) => page.locator(`.iwac-reading-room__picture--${x}`)), light = page.locator('[data-theme-toggle]').first();
  /** The theme's button goes from the system's choice to light, then to dark. */
  const choose = async (mode) => { while (await page.locator('body').getAttribute('data-theme-mode') !== mode) await light.click(); };
  await expect(day).toBeVisible();
  await expect(evening).toBeHidden();
  await choose('dark');
  await expect(evening).toBeVisible();
  await expect(day).toBeHidden();
  // Opened in the page, the room follows without being loaded again, and already while its engine is on its way.
  let arrive;
  await page.route(/\/asset\/(dist|js)\/app\.js/, async (route) => { await new Promise((r) => { arrive = r; }); await route.continue(); });
  await part(page, 'enter').click();
  const frame = page.frameLocator('.iwac-reading-room__frame'), room = frame.locator('body');
  await expect(room).toHaveCSS('background-color', rgb('dark', '--surface'));
  await choose('light');
  await expect(room).toHaveCSS('background-color', rgb('light', '--surface'));
  arrive();
  await expect(frame.locator('#contenu a').first()).toBeVisible();
  await choose('dark');
  await expect(room).toHaveCSS('background-color', rgb('dark', '--surface'));
  // On its own page too, whatever the system prefers.
  await page.unroute(/\/asset\/(dist|js)\/app\.js/);
  await page.goto('/s/westafrica/reading-room/togo');
  await expect(page.locator('body')).toHaveCSS('background-color', rgb('dark', '--surface'));
});

test('opened under the masthead, the room comes out of it', async ({ page }) => {
  await asList(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const top = (selector) => page.locator(selector).evaluate((e) => e.getBoundingClientRect().top), foot = (selector) => page.locator(selector).evaluate((e) => e.getBoundingClientRect().bottom);
  for (const height of [900, 600, 500]) {
    await page.setViewportSize({ width: 1280, height });
    await page.goto(HERE);
    // The masthead goes away as the reader goes down, and comes back as they go up.
    await page.evaluate(() => scrollTo({ top: document.querySelector('.iwac-reading-room__stage').getBoundingClientRect().top + scrollY + 40, behavior: 'instant' }));
    await page.mouse.move(640, height - 40);
    await page.mouse.wheel(0, -90);
    await expect.poll(() => top('.main-header')).toBe(0);
    await expect.poll(() => top('.iwac-reading-room__stage')).toBeLessThan(await foot('.main-header'));
    await part(page, 'enter').click();
    await expect.poll(async () => await top('.iwac-reading-room__frame') - await foot('.main-header'), { message: `in a window ${height} pixels high` }).toBeGreaterThanOrEqual(0);
  }
});

test('the block makes no page wider', async ({ page }) => {
  await asList(page);
  const width = () => page.evaluate(() => document.documentElement.scrollWidth);
  for (const url of [HERE, ELSEWHERE]) {
    for (const wide of [320, 390, 768, 1280, 1920]) {
      await page.setViewportSize({ width: wide, height: 800 });
      await page.goto(url);
      // Beside what the theme does by itself: Omeka's own keeps something out of sight, far to the right.
      const [closed, box] = [await width(), await part(page, 'stage').boundingBox()];
      if (wide > 767) await part(page, 'enter').click();
      const opened = await width();
      await page.locator('.block-iwacReadingRoom').evaluate((e) => e.remove());
      expect([closed, opened, box.x >= 0 && box.x + box.width <= wide], `${url}, ${wide} pixels wide`).toEqual([await width(), await width(), true]);
    }
  }
});

test('in the theme Omeka ships, the block keeps the light colours of ours', async ({ page }) => {
  await page.goto(ELSEWHERE);
  expect(await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--primary'))).toBe('');
  for (const [name, property, token] of WORN.filter(([, , t]) => t in tokens.light)) await expect(part(page, name), `${name}, ${property}`).toHaveCSS(property, rgb('light', token));
  expect(await problems(page)).toEqual([]);
});
