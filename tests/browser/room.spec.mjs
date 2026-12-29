// The room as a reader meets it: in both languages, as a list, inside a site page, and when something is missing.
import fs from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base } from '@playwright/test';

const FR = '/s/afrique_ouest/salle-de-lecture/togo', EN = '/s/westafrica/reading-room/togo';
const picture = fs.readFileSync(new URL('../../asset/rooms/togo/img/apercu-jour-large.webp', import.meta.url));

const test = base.extend({
  /** What the page complained of. A test that expects a complaint empties it. */
  said: [async ({ page }, use) => {
    const said = [];
    page.on('pageerror', (e) => said.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') said.push(m.text()); });
    await use(said);
    expect(said).toEqual([]);
  }, { auto: true }],
  /** The collection's images never come from its server: one picture stands for all of them. */
  images: [async ({ page }, use) => {
    const asked = [];
    await page.route('https://islam.zmo.de/**', (route) => { asked.push(route.request().url()); return route.fulfill({ contentType: 'image/webp', headers: { 'access-control-allow-origin': '*' }, body: picture }); });
    await use(asked);
  }, { auto: true }],
});

/** The reader's own choice, « Without 3D »: nothing is drawn, and the list fills the page. */
const asList = (page) => page.addInitScript(() => localStorage.setItem('iwac-reading-rooms-liste', 'true'));
const problems = async (page) => (await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`);

for (const { lang, url, title, open, records } of [
  { lang: 'fr', url: FR, title: 'Dans les rayonnages', open: 'Ouvrir la notice', records: 'https://islam.zmo.de/afrique_ouest/item/' },
  { lang: 'en', url: EN, title: 'In the Stacks', open: 'Open the record', records: 'https://islam.zmo.de/westafrica/item/' },
]) {
  test(`${lang}: the list leads from the room to a record, and back`, async ({ page }) => {
    await asList(page);
    await page.goto(url);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await page.locator('#contenu a[href="#titre-togo-presse"]').first().click();
    await page.locator('#contenu a[href="#volume-togo-presse-2015-t3"]').first().click();
    await page.locator('#contenu a[href="#iwac-article-0012394"]').first().click();
    await expect(page).toHaveURL(/#iwac-article-0012394$/);
    await expect(page.locator('#contenu').getByRole('link', { name: open })).toHaveAttribute('href', `${records}iwac-article-0012394`);
    await page.goBack();
    await expect(page).toHaveURL(/#volume-togo-presse-2015-t3$/);
    await expect(page.locator('#contenu h2')).toContainText('2015');
  });
}

test('a link to a document opens it, with its image cleaned by the worker', async ({ page, images }) => {
  await asList(page);
  await page.goto(`${EN}#iwac-article-0012394`);
  const canvas = page.locator('#contenu canvas').first();
  await expect(canvas).toBeVisible();
  expect(await canvas.evaluate((c) => c.width)).toBeGreaterThan(300);
  expect(images.every((u) => /^https:\/\/islam\.zmo\.de\/(files\/large\/[0-9a-f]{40}\.jpg|iiif\/3\/\d+\/full\/!1600,1600\/0\/default\.jpg)$/.test(u)), images.join('\n')).toBe(true);
});

for (const colorScheme of ['light', 'dark']) {
  test.describe(colorScheme, () => {
    test.use({ colorScheme, contextOptions: { reducedMotion: 'reduce' } });
    test(`axe finds nothing in the list, ${colorScheme} @axe`, async ({ page }) => {
      await asList(page);
      await page.goto(EN);
      for (const key of ['salle', 'titre-togo-presse', 'volume-togo-presse-2015-t3', 'iwac-article-0012394', 'vrac-tri', 'carton', 'iwac-issue-0001494']) {
        await page.evaluate((k) => { location.hash = k; }, key);
        await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
        expect(await problems(page), key).toEqual([]);
      }
    });
    test(`axe finds nothing in the block, ${colorScheme} @axe`, async ({ page }) => {
      await page.addInitScript((theme) => localStorage.setItem('iwac-theme-preference', theme), colorScheme);
      await page.goto('/s/westafrica/page/room');
      await expect(page.locator(`.iwac-reading-room__picture--${colorScheme === 'dark' ? 'evening' : 'day'}`)).toBeVisible();
      await expect(page.locator(`.iwac-reading-room__picture--${colorScheme === 'dark' ? 'day' : 'evening'}`)).toBeHidden();
      expect(await problems(page)).toEqual([]);
    });
  });
}

test('the block opens the room in its place, and leaves the reader’s history alone', async ({ page }) => {
  await asList(page);
  await page.goto('/s/westafrica/page/room');
  const before = await page.evaluate(() => history.length);
  await page.getByRole('link', { name: 'Enter the room' }).click();
  const frame = page.frameLocator('.iwac-reading-room__frame');
  await expect(page.locator('.iwac-reading-room__frame')).toBeFocused();
  await frame.locator('#contenu a[href="#titre-togo-presse"]').first().click();
  await expect(frame.locator('#contenu h2')).toContainText('Togo-Presse');
  expect(await page.evaluate(() => history.length)).toBe(before);
  // From the frame, « Enlarge » leads to the same place on the room's own page.
  await expect(frame.locator('#agrandir')).toHaveAttribute('href', new RegExp(`${EN}#titre-togo-presse$`));
});

test('the block’s second link leads to the list, and leaves the reader’s choice of drawing alone', async ({ page }) => {
  await page.goto('/s/westafrica/page/room');
  await page.getByRole('link', { name: 'Browse the list' }).click();
  await expect(page).toHaveURL(new RegExp(`${EN}\\?list=1$`));
  await expect(page.locator('#contenu a[href="#titre-togo-presse"]').first()).toBeVisible();
  await expect(page.locator('#dessin')).toBeHidden();
  await expect(page.getByRole('button', { name: 'With 3D' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('iwac-reading-rooms-liste'))).toBeNull();
});

test('on a telephone, the block’s link leads to the room’s own page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await asList(page);
  await page.goto('/s/westafrica/page/room');
  await page.getByRole('link', { name: 'Enter the room' }).click();
  await expect(page).toHaveURL(new RegExp(`${EN}$`));
  await expect(page.locator('#contenu a[href="#titre-togo-presse"]').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('without WebGL, the page says so and the list does the rest', async ({ page, said }) => {
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return /webgl/.test(kind) ? null : get.call(this, kind, ...more); }; });
  await page.goto(EN);
  await expect(page.locator('#avis')).toBeVisible();
  await page.locator('#contenu a[href="#titre-togo-presse"]').first().click();
  await expect(page.locator('#contenu h2')).toContainText('Togo-Presse');
  said.length = 0;
});

test('when the engine does not arrive, the page says so', async ({ page, said }) => {
  await page.route('**/asset/dist/app.js*', (route) => route.abort());
  await page.goto(EN);
  await expect(page.getByText('The visit could not start.')).toBeVisible();
  await expect(page.getByText('This room needs JavaScript.')).toBeHidden();
  said.length = 0;
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the page tells what the room holds, and leads back to the site', async ({ page }) => {
    await page.goto(EN);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('In the Stacks');
    await expect(page.locator('.chapo')).toContainText('329');
    await expect(page.locator('.fiche noscript p')).toBeVisible(); // getByText does not look inside <noscript>
    await expect(page.locator('.fiche noscript p')).toHaveText('This room needs JavaScript.');
    await expect(page.getByText('The visit could not start.')).toBeHidden();
    await expect(page.getByRole('link', { name: 'Islam West Africa Collection' })).toBeVisible();
  });
});

test('the room is drawn, and one can walk, open a volume and put it back @drawing', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 640, height: 480 });
  await page.goto(EN);
  const app = page.locator('#app'), room = page.locator('#dessin'), card = page.locator('#cartel-titre');
  await expect(app).toHaveAttribute('data-dessin', 'pret', { timeout: 120_000 });
  // An empty canvas makes a picture of a few kilobytes.
  const start = await room.screenshot({ timeout: 60_000 });
  expect(start.length).toBeGreaterThan(80_000);
  await page.getByRole('button', { name: 'Forward' }).click();
  await expect.poll(async () => (await room.screenshot({ timeout: 60_000 })).equals(start), { timeout: 60_000 }).toBe(false);
  await page.evaluate(() => { location.hash = 'volume-togo-presse-2015-t3'; });
  await expect(card).toContainText('2015');
  await page.locator('#reculer').click({ timeout: 60_000 });
  await expect(card).toHaveText('Togo-Presse');
});
