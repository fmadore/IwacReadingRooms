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

  test(`${id}: retry only the missing part of an open record`, async ({ page }) => {
    await asList(page);
    for (const [doc, path, part] of [[clipping, `summaries.en/${clipping.titre.id}`, 'resume'], [issue, `toc/${issue.titre.id}/${issue.date.a}`, 'sommaire']]) {
      await page.route(`**/data/${path}.json*`, (r) => r.fulfill({ contentType: 'application/json', body: '{' }), { times: 1 });
      await page.goto(`${url}#${doc.f}`);
      const slot = page.locator(`[data-partie="${part}"]`);
      await slot.getByRole('button', { name: 'Try again' }).click();
      await expect(slot).not.toHaveAttribute('aria-busy', 'true');
      await expect(slot.locator('[data-relancer], .attendu')).toHaveCount(0);
      await expect(slot).toBeVisible();
    }
  });

  for (const K of model.coins.filter((x) => x.comparaison)) {
    if (definition.planche?.vignettes && K.proches.every((q) => model.cles.get(q.cle)?.type === 'numero')) {
      test(`${id}: the rack and its issues open without the drawing sheet`, async ({ page, images }) => {
        const asked = new Set(), keys = K.proches.map((q) => q.cle);
        page.on('request', (r) => {
          const path = new URL(r.url()).pathname;
          if (path.includes('/vignettes/') || path.endsWith('/unes.webp')) asked.add(path.split('/').pop());
        });
        await page.goto(`${url}?list=1#${K.id}`);
        const covers = page.locator('.presentoir a');
        await expect(covers).toHaveCount(keys.length);
        await expect.poll(() => [...asked].sort()).toEqual(keys.map((k) => `${k}.webp`).sort());
        expect(images).toEqual([]);
        for (const [width, columns] of [[1280, 4], [390, 2], [320, 1]]) {
          await page.setViewportSize({ width, height: 800 });
          await expect.poll(() => covers.evaluateAll((links) => new Set(links.map((a) => a.offsetLeft)).size)).toBe(columns);
          expect(await page.locator('.fiche').evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
        }
        await expect(covers.first().locator('small')).toHaveAttribute('lang', 'fr');
        await covers.first().click();
        await expect(page.locator('.une canvas[data-la], .une img')).toBeVisible();
        expect(asked.has('unes.webp')).toBe(false);
        await page.goBack();
        await expect(covers.first()).toBeFocused();
      });
    }

    test(`${id}: compare the documents at ${K.id} without changing a saved table`, async ({ page }) => {
      await asList(page);
      const key = `iwac-reading-rooms-${id}-table`, saved = JSON.stringify({ documents: [issue.f], ordre: 'date' });
      await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [key, saved]);
      await page.goto(K.depart ? url : `${url}#${K.id}`);
      const list = page.locator('#contenu');
      if (K.depart) await list.getByRole('link', { name: K.depart }).click();
      await list.getByRole('link', { name: K.comparer }).click();
      await expect(list.locator('.garde a').first()).toHaveAttribute('href', `#${K.comparaison[0]}`);
      await expect(list.locator('.decotes > li')).toHaveCount(K.proches.length - 1);
      await expect(list.locator('.decotes > li > a').first()).toHaveAttribute('href', `#${K.comparaison[1]}`);
      expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(saved);
    });
  }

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
      const start = model.coins.find((x) => x.depart && x.comparaison);
      if (start) {
        const action = page.locator('#piste');
        await expect(action).toHaveText(start.depart, slow);
        await action.click(slow);
        await expect(action).toHaveText(start.comparer, slow);
        await action.click(slow);
        await expect(app).toHaveClass(/\bpartage\b/, slow);
        await expect(page.locator('#lui')).toContainText(model.cles.get(start.comparaison[0]).objet.titre.nom, slow);
        await expect(page.locator('#autre')).toContainText(model.cles.get(start.comparaison[1]).objet.titre.nom, slow);
        await page.keyboard.press('Escape');
      }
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
