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

test('in the list, a document stays in view while the others go by', async ({ page }) => {
  await asList(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`${EN}#table=iwac-article-0008762,iwac-article-0008763,iwac-article-0008759`);
  const list = page.locator('#contenu'), kept = list.locator('.garde'), others = list.locator('.decotes > li'), keep = { name: /^Keep .+ in view$/ }, stop = kept.getByRole('button', { name: 'End the comparison' });
  await expect(others).toHaveCount(3);
  await others.nth(1).getByRole('button', keep).click();
  await expect(kept).toContainText('2 March 1994');
  await expect(stop).toBeFocused();
  await expect(others).toHaveCount(2);
  await expect(others.locator('.delai')).toHaveText(['7 days earlier', '14 days later']);
  await others.last().getByRole('button', keep).scrollIntoViewIfNeeded();
  await expect(kept.locator('.garde-tete')).toBeInViewport({ ratio: 1 });
  // On paper nothing stays put: it comes first, whole, and the others follow.
  await page.emulateMedia({ media: 'print' });
  expect(await kept.evaluate((e) => [getComputedStyle(e).position, e.scrollHeight - e.clientHeight])).toEqual(['static', 0]);
  await expect(stop).toBeHidden();
  await expect(others.last()).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  // On a telephone it folds down to its date, to leave room for the others. Paper shows all of it, folded or not.
  await page.setViewportSize({ width: 390, height: 800 });
  const fold = kept.getByRole('button', { name: 'Show this document' }), body = kept.locator('#garde-corps');
  await expect(fold).toHaveAttribute('aria-expanded', 'true');
  await fold.click();
  await expect(fold).toHaveAttribute('aria-expanded', 'false');
  await expect(body).toBeHidden();
  await page.emulateMedia({ media: 'print' });
  await expect(body).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  await stop.click();
  await expect(others).toHaveCount(3);
  await expect(others.nth(1).getByRole('button', keep)).toBeFocused();
});

test('a link can show two documents of a table side by side', async ({ page }) => {
  await asList(page);
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => { globalThis.copied = text; } } }));
  const table = '#table=iwac-article-0008762,iwac-article-0008763,iwac-article-0008759', two = `${table}&garde=iwac-article-0008763&face=iwac-article-0008759`;
  await page.goto(EN + two);
  const list = page.locator('#contenu'), kept = list.locator('.garde');
  await expect(kept).toContainText('2 March 1994');
  await expect(list.locator('.decotes > li')).toHaveCount(2);
  // Copied from there, the link says the same thing; once the comparison is over, it names the table alone.
  const copy = async () => { await list.getByRole('button', { name: 'Copy or share' }).click(); await list.getByRole('button', { name: 'Copy the link' }).click(); return page.evaluate(() => globalThis.copied); };
  expect((await copy()).split('#')[1]).toBe(two.slice(1));
  await kept.getByRole('button', { name: 'End the comparison' }).click();
  await list.getByRole('button', { name: 'Copy the link' }).click();
  expect((await page.evaluate(() => globalThis.copied)).split('#')[1]).toBe(table.slice(1));
  // Coming back from a document does not start the comparison again.
  await list.locator('.decotes > li > a').first().click();
  await page.goBack();
  await expect(list.locator('.decotes > li')).toHaveCount(3);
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
      await page.getByRole('button', { name: /^Keep .+ in view$/ }).first().click();
      expect(await problems(page), 'a document kept in view').toEqual([]);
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
  /** What is drawn makes a large picture. An empty canvas, or a black one, makes one of a few kilobytes. */
  const drawn = async (page, what) => {
    const picture = await page.locator('#dessin').screenshot({ timeout: 60_000 });
    expect(picture.length, what).toBeGreaterThan(80_000);
    return picture;
  };

  test('the room is drawn, and one can walk, open a volume and put it back @drawing', async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 640, height: 480 });
    await page.goto(EN);
    const app = page.locator('#app'), room = page.locator('#dessin'), card = page.locator('#cartel-titre');
    await expect(app).toHaveAttribute('data-dessin', 'pret', { timeout: 120_000 });
    const start = await drawn(page, 'the room');
    await page.getByRole('button', { name: 'Forward' }).click();
    await expect.poll(async () => (await room.screenshot({ timeout: 60_000 })).equals(start), { timeout: 60_000 }).toBe(false);
    await page.evaluate(() => { location.hash = 'volume-togo-presse-2015-t3'; });
    await expect(card).toContainText('2015');
    await page.locator('#reculer').click({ timeout: 60_000 });
    await expect(card).toHaveText('Togo-Presse');
  });

  test('a page is there when one looks at it closely: an issue, a bound clipping, a loose one @drawing', async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 640, height: 480 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(EN);
    const app = page.locator('#app');
    await expect(app).toHaveAttribute('data-dessin', 'pret', { timeout: 120_000 });
    for (const [key, name] of [['iwac-issue-0001491', '197'], ['iwac-article-0012394', 'Tabaski'], ['iwac-article-0008764', 'zakat']]) {
      await page.evaluate((k) => { location.hash = k; }, key);
      await expect(page.locator('#cartel-titre')).toContainText(name);
      await page.keyboard.press('Enter');
      await expect(app).toHaveClass(/\bpres\b/);
      await drawn(page, `${key}, up close`);
      await page.keyboard.press('Escape');
      await expect(app).not.toHaveClass(/\bpres\b/);
    }
    // An eye sent nowhere stayed there: the drawing was black until the page was loaded again.
    await page.evaluate(() => { location.hash = 'salle'; });
    await drawn(page, 'the room, afterwards');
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

  test('a document kept in view shares the picture with the others @drawing', async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 640, height: 480 });
    await page.goto(`${FR}#table=iwac-article-0008762,iwac-article-0008763,iwac-article-0008759`);
    const app = page.locator('#app'), kept = page.locator('#lui'), other = page.locator('#autre'), slow = { timeout: 60_000 };
    await expect(app).toHaveAttribute('data-dessin', 'pret', { timeout: 120_000 });
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Garder sous les yeux' }).click(slow);
    await expect(kept).toContainText('23 février 1994', slow);
    await expect(other).toContainText('2 mars 1994 · 7 jours plus tard');
    expect(await problems(page)).toEqual([]);
    // The next one comes beside it; then it takes its place.
    await page.locator('#suivant').click(slow);
    await expect(other).toContainText('16 mars 1994 · 21 jours plus tard', slow);
    await page.locator('#garder').click(slow);
    await expect(kept).toContainText('16 mars 1994', slow);
    // Side by side or one above the other, the two halves fill the picture, and the buttons keep to the second.
    for (const [width, height] of [[1100, 700], [807, 605], [740, 340], [480, 800], [360, 640]]) {
      await page.setViewportSize({ width, height });
      await expect.poll(async () => {
        const [a, b, c] = await Promise.all([kept, other, page.locator('#commandes')].map((l) => l.boundingBox())), wide = width > height;
        const buttons = await page.locator('#commandes button:visible').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.bottom, e.scrollWidth - e.clientWidth]; }));
        return [wide ? Math.abs(b.x - a.width) < 2 : Math.abs(b.y - a.y - a.height) < 2, c.y > b.y, buttons.every(([l, r, bottom, over]) => l >= (wide ? b.x : 0) && r <= width && bottom <= height && over <= 0)];
      }, { ...slow, message: `${width} × ${height}` }).toEqual([true, true, true]);
      // On a telephone held sideways, the two pages need the height that the room's name takes.
      await expect(page.locator('.tete')).toBeVisible({ visible: height > 460 });
    }
    // One step back shows the others together; one more, the whole table.
    await page.keyboard.press('Escape');
    await expect(other).toContainText('Les 2 autres documents', slow);
    await page.keyboard.press('Escape');
    await expect(kept).toBeHidden(slow);
    await expect(app).toHaveAttribute('data-arret', 'table');
    // A link can lead straight to two of them, up close.
    await page.evaluate(() => { location.hash += '&garde=iwac-article-0008763&face=iwac-article-0008762'; });
    await expect(kept).toContainText('2 mars 1994', slow);
    await expect(other).toContainText('23 février 1994 · 7 jours plus tôt', slow);
  });
});
