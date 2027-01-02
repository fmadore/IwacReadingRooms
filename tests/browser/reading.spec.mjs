import { openRoom } from '../js/room.mjs';
import { expect, test } from './page.mjs';

const { model, file } = await openRoom('grande-salle');
const [a, b] = model.coupures.filter((c) => c.volume && !c.m.length);
const path = '/s/westafrica/reading-room/grande-salle', api = `https://islam.zmo.de/api/items/${a.id}`;
const text = '<em>Transcription</em>\n\n' + 'Premier paragraphe.\n'.repeat(100);
const response = { headers: { 'access-control-allow-origin': '*' }, json: {
  'o:id': Number(a.id), 'o:is_public': true, 'dcterms:identifier': [{ '@value': a.f }],
  'bibo:content': [{ is_public: true, type: 'literal', '@value': text }, { is_public: false, type: 'literal', '@value': 'Privé' }],
} };

test('a public text stays readable on a lost connection and clears separately from the table', async ({ page }) => {
  const opening = page.locator('#lecture-fiche'), paper = page.locator('#article');
  const catalogue = [];
  // The local server uses no-store. Allow just this public, versioned room file.
  await page.route('**/data/piles.json*', (route) => route.fulfill({
    path: file('data/piles.json'), contentType: 'application/json', headers: { 'cache-control': 'public' },
  }));
  page.on('request', (r) => { if (r.url().includes('data/piles.json')) catalogue.push(r.url()); });
  await page.route(api, (route) => route.fulfill(response));
  await page.goto(`${path}?list=1#${a.f}`);
  await opening.click();
  await expect(page.locator('#texte-article')).toHaveText(text.trim());
  await expect(page.locator('#texte-article em')).toHaveCount(0);
  await page.locator('#article article').evaluate((el) => { el.scrollTop = 350; });
  await page.keyboard.press('Escape');
  await expect(paper).toBeHidden();
  await opening.click();
  await expect.poll(() => page.locator('#article article').evaluate((el) => el.scrollTop)).toBeGreaterThan(300);
  await page.locator('#retour-article').click();
  await page.locator('#contenu [data-decote]').first().click();
  await expect(page.locator('#tablee-n')).toHaveText('1');
  await page.addInitScript((item) => {
    const original = window.fetch;
    window.fetch = (url, opts) => String(url) === item ? Promise.reject(new TypeError('offline')) : original(url, opts);
  }, api);
  await page.reload();
  await expect(opening).toHaveText('Read the text');
  expect(catalogue).toHaveLength(1);
  await page.locator('#stockage summary').click();
  await page.locator('#vider-cache').click();
  await expect(page.locator('#cache-etat')).toHaveText('Cache cleared.');
  await page.reload();
  await expect(opening).toHaveText('Text unavailable. Retry');
  await expect(page.locator('#tablee-n')).toHaveText('1');
  expect(catalogue).toHaveLength(2);
});

test('the text opens over the drawing and returns to the selected document @drawing', async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route(api, (route) => route.fulfill(response));
  await page.goto(`${path}#${a.f}`);
  const app = page.locator('#app');
  await expect(app).toHaveAttribute('data-dessin', 'pret', { timeout: 180_000 });
  await page.getByRole('button', { name: 'Read the text', exact: true }).click();
  await expect(page.locator('#article')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#article')).toBeHidden();
  await expect(page.locator('#lecture')).toBeFocused();
  await page.evaluate((ids) => { location.hash = 'table=' + ids.join(','); }, [a.f, b.f]);
  await page.locator('#comparer').click();
  await expect(app).toHaveClass(/partage/);
  await page.locator('#rendre').click();
  await page.locator('#reculer').click();
  await page.locator('#lecture').click();
  await expect(app).toHaveClass(/pres/);
  await page.locator('#precedent').click();
  await page.locator('#lecture-pres').click();
  await expect(page.locator('#texte-article')).toHaveText(text.trim());
  await page.locator('#retour-article').click();
  await expect(app).toHaveClass(/pres/);
  await expect(app).toHaveAttribute('data-arret', 'table');
});
