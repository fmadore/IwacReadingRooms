// What the browser tests share: a page that never reaches the collection's server, and says what it complained of.
import fs from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base } from '@playwright/test';

export { expect };
const picture = fs.readFileSync(new URL('../../asset/rooms/togo/img/apercu-jour-large.webp', import.meta.url));

export const test = base.extend({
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
    await page.route('https://islam.zmo.de/api/items/*', (route) => route.fulfill({ json: {}, headers: { 'access-control-allow-origin': '*' } }));
    await use(asked);
  }, { auto: true }],
});

/** The reader's own choice, « Without 3D »: nothing is drawn, and the list fills the page. */
export const asList = (page) => page.addInitScript(() => localStorage.setItem('iwac-reading-rooms-liste', 'true'));
/** What the address names, without loading the page again. */
export const follow = (page, key) => page.evaluate((k) => { location.hash = k; }, key);
export const problems = async (page) => (await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`);
