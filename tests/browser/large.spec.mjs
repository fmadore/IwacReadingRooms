// A large room as a reader meets it: its lists come at once, the rest title by title, and many documents have no public image.
// The documents are found in the room's own data: a new state of the collection breaks no test.
import { sansImage } from '../../asset/js/modele.js';
import { openRoom, ROOMS } from '../js/room.mjs';
import { asList, expect, follow, problems, test } from './page.mjs';

/** A long list is written when its fold opens. */
const unfold = (page) => page.evaluate(() => document.querySelectorAll('#contenu details').forEach((d) => { d.open = true; }));

for (const id of ROOMS) {
  const { definition, model } = await openRoom(id, 'en');
  if (!definition.parties) continue;
  const url = `/s/westafrica/reading-room/${id}`, bound = model.coupures.filter((c) => c.volume), loose = model.coupures.filter((c) => c.exemplaire);
  const card = bound.find(sansImage), clipping = bound.find((c) => c.m.length === 1), several = loose.find((c) => c.m.length > 1), issue = model.numeros.find((n) => !sansImage(n) && n.u < 0), hidden = model.numeros.find(sansImage);

  test(`${id}: the lists come first, and the rest title by title`, async ({ page, images }) => {
    const asked = [], list = page.locator('#contenu');
    page.on('request', (r) => { const f = new URL(r.url()).pathname.split(`/rooms/${id}/`)[1]; if (/^data\/(summaries|sources|toc)/.test(f)) asked.push(f); });
    await asList(page);
    await page.goto(url);
    await list.locator('summary').first().waitFor();
    await unfold(page);
    await expect(list.locator(`a[href="#titre-${card.titre.id}"]`).first()).toBeVisible();
    expect(asked, 'nothing of a title before one opens it').toEqual([]);

    await follow(page, card.f);
    await expect(list.locator('.absente')).toHaveText('The image is not public.');
    await expect(list.getByRole('link', { name: 'Open the record' })).toHaveAttribute('href', new RegExp(`/${card.f}$`));
    await expect.poll(() => asked).toEqual([`data/summaries.en/${card.titre.id}.json`]);
    expect(images, 'no image asked for a record that has none').toEqual([]);

    await follow(page, clipping.f);
    // A browser without OffscreenCanvas (WebKit on Windows) shows the image as the collection has it, not cleaned.
    await expect(list.locator('canvas[data-image][data-la], img[src*="/files/large/"]')).toHaveCount(1);
    expect(asked).toContain(`data/sources/${clipping.titre.id}.json`);
    expect(images.length).toBeGreaterThan(0);

    await follow(page, issue.f);
    await expect(list.locator('ul.sommaire > li').first()).toBeVisible();
    expect(asked).toContain(`data/toc/${issue.titre.id}/${issue.date.a}.json`);
  });

  for (const colorScheme of ['light', 'dark']) {
    test.describe(colorScheme, () => {
      test.use({ colorScheme, contextOptions: { reducedMotion: 'reduce' } });
      test(`${id}: axe finds nothing in the list, ${colorScheme} @axe`, async ({ page }) => {
        test.setTimeout(120_000);
        await asList(page);
        await page.goto(url);
        for (const key of ['salle', `titre-${card.titre.id}`, card.volume.id, card.f, several.f, several.exemplaire.tas.id, issue.titre.id, issue.f, ...model.coins.map((c) => c.id), `table=${card.f},${several.f},${issue.f}`]) {
          await follow(page, key);
          await unfold(page);
          await expect(page.locator('.attendu')).toHaveCount(0);
          expect(await problems(page), key).toEqual([]);
        }
      });
    });
  }

  test.describe('drawn', () => {
    test.describe.configure({ mode: 'default' });
    const slow = { timeout: 60_000 };
    /** An empty canvas, or a black one, makes a picture of a few kilobytes. */
    const drawn = async (page, what) => expect((await page.locator('#dessin').screenshot(slow)).length, what).toBeGreaterThan(80_000);

    test(`${id}: a card stands for an image that is not public, and one puts the volume back where it was @drawing`, async ({ page }) => {
      test.setTimeout(300_000);
      await page.setViewportSize({ width: 640, height: 480 });
      await page.goto(`${url}#${card.f}`);
      const label = page.locator('#cartel-titre');
      await expect(page.locator('#app')).toHaveAttribute('data-dessin', 'pret', { timeout: 180_000 });
      await expect(label).toHaveText(card.t);
      await expect(page.locator('#cartel-note')).toContainText('not public');
      await drawn(page, card.f);
      await page.locator('#reculer').click(slow);
      await expect(label).toContainText(card.titre.nom, slow);
    });

    test(`${id}: a page is there when one looks at it closely, whatever stands for it @drawing`, async ({ page }) => {
      test.setTimeout(480_000);
      await page.setViewportSize({ width: 640, height: 480 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(url);
      const app = page.locator('#app');
      await expect(app).toHaveAttribute('data-dessin', 'pret', { timeout: 180_000 });
      for (const x of [issue, clipping, several, card]) {
        await page.evaluate((k) => { location.hash = k; }, x.f);
        await expect(page.locator('#cartel-titre')).toContainText(x.t || x.titre.nom, slow);
        await page.keyboard.press('Enter');
        await expect(app).toHaveClass(/\bpres\b/);
        await drawn(page, `${x.f}, up close`);
        await page.keyboard.press('Escape');
        await expect(app).not.toHaveClass(/\bpres\b/);
      }
      // An issue whose cover is not public lies on the table under its name: there is nothing more to read on it.
      await page.evaluate((k) => { location.hash = k; }, hidden.f);
      await expect(page.locator('#cartel-titre')).toContainText(hidden.titre.nom, slow);
      await page.keyboard.press('Enter');
      await expect(app).not.toHaveClass(/\bpres\b/);
      await drawn(page, hidden.f);
      await page.evaluate(() => { location.hash = 'salle'; });
      await drawn(page, 'the room, afterwards');
    });
  });
}
