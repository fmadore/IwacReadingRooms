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
/** Documents that an earlier visit left on the table. */
const leftAside = (page, ...keys) => page.addInitScript((documents) => localStorage.setItem('iwac-reading-rooms-togo-table', JSON.stringify({ documents, ordre: 'trouvaille' })), keys);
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

test('a document set aside waits on the table, through a reload', async ({ page }) => {
  await asList(page);
  await page.goto(`${EN}#iwac-article-0012394`);
  const counter = page.locator('#tablee'), list = page.locator('#contenu'), kept = list.locator('.decotes > li > a');
  await expect(list.getByRole('button', { name: 'Set aside' })).toBeVisible();
  await expect(counter).toBeHidden();
  await list.getByRole('button', { name: 'Set aside' }).click();
  await expect(page.locator('#annonce')).toHaveText('Set aside. On the table: 1.');
  await page.evaluate(() => { location.hash = 'iwac-article-0008764'; });
  await list.getByRole('button', { name: 'Set aside' }).click();
  await counter.click();
  await expect(list.locator('h2')).toHaveText('Your table');
  // The address names the documents, in the order they are shown: copying it is enough to share the table.
  await expect(page).toHaveURL(/#table=iwac-article-0012394,iwac-article-0008764$/);
  await list.getByRole('button', { name: 'Sort by date' }).click();
  await expect(page).toHaveURL(/#table=iwac-article-0008764,iwac-article-0012394$/);
  await page.reload();
  await expect(kept).toHaveCount(2);
  await expect(counter).toContainText('2');
  await kept.first().click();
  await expect(page).toHaveURL(/#iwac-article-0008764$/);
  await page.goBack();
  await expect(list.locator('h2')).toHaveText('Your table');
  await list.getByRole('button', { name: /^Take off/ }).first().click();
  await expect(kept).toHaveCount(1);
  await list.getByRole('button', { name: 'Put everything back' }).click();
  await expect(kept).toHaveCount(0);
  await expect(counter).toBeHidden();
  await list.getByRole('button', { name: 'Take them out again' }).click();
  await expect(kept).toHaveCount(1);
});

test('a link to someone’s table shows it, and leaves the reader’s own alone until asked', async ({ page }) => {
  await asList(page);
  await leftAside(page, 'iwac-issue-0001494');
  await page.goto(`${EN}#table=iwac-article-0008764,nowhere,iwac-article-0012394`);
  const list = page.locator('#contenu'), kept = list.locator('.decotes > li > a');
  await expect(list.locator('h2')).toHaveText('A shared table');
  await expect(kept).toHaveCount(2);
  await expect(page.locator('#tablee')).toContainText('1');
  await list.getByRole('button', { name: 'Put them on my table' }).click();
  await expect(list.locator('h2')).toHaveText('Your table');
  await expect(kept).toHaveCount(3);
});

test('a table can be given as a link or as a list, even when the clipboard refuses', async ({ page }) => {
  await asList(page);
  await leftAside(page, 'iwac-article-0008764', 'iwac-article-0008762');
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => { if (globalThis.refused) throw new Error('refused'); globalThis.copied = text; } } }));
  await page.goto(`${EN}#table`);
  const list = page.locator('#contenu');
  await expect(list).toContainText('Keywords that several clippings share: ');
  // What copies the table stays folded, so that the documents come first.
  const link = list.getByRole('button', { name: 'Copy the link' });
  await expect(link).toBeHidden();
  await list.getByRole('button', { name: 'Copy or share' }).click();
  await link.click();
  await expect(page.locator('#astuce')).toContainText('Link copied');
  expect(await page.evaluate(() => globalThis.copied)).toMatch(/^http.+\/s\/westafrica\/reading-room\/togo#table=iwac-article-0008764,iwac-article-0008762$/);
  await page.evaluate(() => { globalThis.refused = true; });
  await list.getByRole('button', { name: 'Copy the list' }).click();
  await expect(list.getByRole('textbox')).toBeFocused();
  await expect(list.getByRole('textbox')).toHaveValue(/westafrica\/item\/iwac-article-0008762/);
  // On paper, that text goes, and the documents stay.
  await page.emulateMedia({ media: 'print' });
  await expect(list.locator('#a-copier')).toBeHidden();
  await expect(list.locator('.decotes > li').last()).toBeVisible();
});

test('on paper, the list is whole, and a record goes by its address', async ({ page }) => {
  await asList(page);
  await leftAside(page, 'iwac-article-0008764', 'iwac-article-0008762', 'iwac-issue-0001494');
  await page.goto(`${FR}#table`);
  const list = page.locator('#contenu'), address = list.getByText('https://islam.zmo.de/afrique_ouest/item/iwac-issue-0001494', { exact: true });
  await expect(list.locator('h2')).toHaveText('Votre table');
  await expect(address).toBeHidden();
  await page.emulateMedia({ media: 'print' });
  await expect(address).toBeVisible();
  await expect(page.getByRole('button')).toHaveCount(0);
  // Nothing scrolls inside the page any more: what does not fit goes to the next sheet.
  expect(await page.locator('.fiche').evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThan(2);
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeGreaterThan(200);
});

test('an address damaged on its way leads to the room', async ({ page }) => {
  await asList(page);
  await page.goto(`${EN}#iwac-article-%`);
  await expect(page.locator('#contenu a[href="#titre-togo-presse"]').first()).toBeVisible();
});

test('a full table says so, and takes nothing more', async ({ page }) => {
  await asList(page);
  await leftAside(page, 'iwac-article-0008756', 'iwac-article-0008757', 'iwac-article-0008758', 'iwac-article-0008492', 'iwac-article-0008494', 'iwac-article-0008645', 'iwac-issue-0001494', 'iwac-issue-0001312');
  await page.goto(`${EN}#iwac-article-0012394`);
  await page.locator('#contenu').getByRole('button', { name: 'Set aside' }).click();
  await expect(page.locator('#astuce')).toContainText('The table is full');
  await expect(page.locator('#tablee')).toContainText('8');
});

for (const colorScheme of ['light', 'dark']) {
  test.describe(colorScheme, () => {
    test.use({ colorScheme, contextOptions: { reducedMotion: 'reduce' } });
    test(`axe finds nothing in the list, ${colorScheme} @axe`, async ({ page }) => {
      await asList(page);
      await page.goto(EN);
      for (const key of ['salle', 'titre-togo-presse', 'volume-togo-presse-2015-t3', 'iwac-article-0012394', 'vrac-tri', 'carton', 'iwac-issue-0001494', 'table', 'table=iwac-issue-0001494,iwac-article-0012394,iwac-article-0008764']) {
        await page.evaluate((k) => { location.hash = k; }, key);
        await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
        expect(await problems(page), key).toEqual([]);
      }
      await page.getByRole('button', { name: 'Put them on my table' }).click();
      await page.getByRole('button', { name: 'Sort by date' }).click();
      expect(await problems(page), 'the reader’s own table, by date').toEqual([]);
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

test.describe('drawn', () => {
  // One after the other: without a graphics card, a single room keeps every processor busy.
  test.describe.configure({ mode: 'default' });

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

  test('documents set aside lie side by side, and leaving the table leads back where one was @drawing', async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 640, height: 480 });
    await leftAside(page, 'iwac-article-0012394', 'iwac-issue-0001494');
    await page.goto(`${FR}#iwac-article-0008764`);
    const app = page.locator('#app'), card = page.locator('#cartel-titre'), counter = page.locator('#tablee'), said = page.locator('#annonce'), slow = { timeout: 60_000 };
    await expect(app).toHaveAttribute('data-dessin', 'pret', { timeout: 120_000 });
    await page.locator('#decote').click(slow);
    await expect(counter).toContainText('3');
    await page.getByRole('button', { name: 'Laisser sur la table' }).click(slow);
    await expect(card).not.toContainText('zakat', slow);
    const place = await card.textContent();
    await counter.click(slow);
    await expect(card).toHaveText('Votre table');
    await page.keyboard.press('ArrowRight');
    await expect(said).toContainText('Tabaski', slow);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Toute la table' })).toBeVisible(slow);
    await expect(card).toContainText('Tabaski');
    await page.keyboard.press('Escape');
    await expect(card).toHaveText('Votre table', slow);
    await page.keyboard.press('Escape');
    await expect(card).toHaveText(place, slow);
    // Whatever the width, what is on the table has its place in the header, on a single line.
    for (const width of [320, 390, 475, 740, 844]) {
      await page.setViewportSize({ width, height: 480 });
      await expect.poll(() => page.locator('.tete').evaluate((e) => e.offsetHeight), slow).toBeLessThan(62);
    }
  });
});
