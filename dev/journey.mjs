// Walks through the buyer journey in a phone-sized browser and saves screenshots.
// Needs a seeded local backend on :5000 and `npm run preview`. Usage: npm run journey -- legacy|v1
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const mode = process.argv[2] ?? 'legacy';
const out = new URL(`./screenshots/${mode}/`, import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'en-IN', timezoneId: 'Asia/Kolkata', permissions: ['clipboard-write', 'clipboard-read'] });
const page = await context.newPage();
page.setDefaultTimeout(6_000);
const problems = [];
page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
page.on('console', (message) => { if (message.type() === 'error' && !/Failed to load resource|ERR_INTERNET/.test(message.text())) problems.push(message.text()); });
page.on('request', (request) => { if (!/^(http:\/\/localhost|data:|blob:)/.test(request.url())) problems.push(`left this computer: ${request.url()}`); });

process.on('uncaughtException', async (error) => {
  console.error(error.message, problems);
  await page.screenshot({ path: `${out}failed.png` }).catch(() => undefined);
  process.exit(1);
});

let step = 0;
const shot = async (name) => { await page.waitForTimeout(600); await page.screenshot({ path: `${out}${String(++step).padStart(2, '0')}-${name}.png` }); console.log(`  ok  ${name}`); };
/** The page on top of the Ionic stack. */
const top = () => page.locator('.ion-page:not(.ion-page-hidden):not(ion-app):not(app-tabs-page):not(ion-modal *)').last();
const sheet = () => page.locator('ion-modal').last();
const tab = (name) => page.locator('ion-tab-button', { hasText: name }).click();
const cards = () => page.locator('app-explore-page app-home-card');
const see = (text, scope = page) => scope.getByText(text).filter({ visible: true }).first().waitFor();

const email = `buyer-${Date.now()}@example.test`;
const password = 'test-password-1';

await page.goto('http://localhost:8100/');
await see('Choose your language');
await shot('welcome');
await page.getByRole('button', { name: 'Get started' }).click();

const start = page.locator('app-home-page');
await start.locator('app-home-card').nth(4).waitFor();
await shot('home');
await start.getByRole('searchbox').fill('Porur');
await start.getByRole('button', { name: 'Search' }).click();
await cards().first().waitFor();
assert.equal(await page.locator('app-explore-page input').inputValue(), 'Porur');
await tab('Home');
await start.getByRole('button', { name: 'Plots' }).click();
await see(/^Plot$/, cards().first());
assert.equal(await page.locator('app-explore-page input').inputValue(), '', 'a tile starts a clean search');
await tab('Home');
await start.getByRole('button', { name: 'More' }).click();
await sheet().getByRole('button', { name: 'Close' }).click();
await sheet().waitFor({ state: 'detached' });
await tab('Home');
await start.locator('app-home-tour-banner button').click();
await see('Drag to look around');
await page.locator('app-tour-page ion-back-button').click();
await page.waitForTimeout(600);
await tab('Home');
await start.getByRole('button', { name: 'Buy' }).click();
console.log('  ok  home search, tiles and 360 banner');

await cards().first().waitFor();
await shot('explore');

// Paging. The old server stops at 50 homes and the app must say so.
await see(mode === 'v1' ? '62 homes' : /Many homes match/);
const expected = mode === 'v1' ? 62 : 50;
for (let i = 0; i < 12 && (await cards().count()) < expected; i++) {
  await page.evaluate(async () => (await document.querySelector('app-explore-page ion-content').getScrollElement()).scrollTo(0, 1e6));
  await page.waitForTimeout(500);
}
assert.equal(await cards().count(), expected);
console.log(`  ok  scrolled to all ${expected} homes`);

await page.locator('app-explore-page').getByRole('button', { name: 'Filters' }).click();
await sheet().getByRole('button', { name: 'Flat' }).click();
await sheet().getByRole('button', { name: '3 BHK' }).click();
await sheet().getByRole('button', { name: 'Price, low to high' }).click();
await shot('filters');
await sheet().getByRole('button', { name: 'Show homes' }).click();
await sheet().waitFor({ state: 'detached' });
await page.waitForTimeout(500);
for (const text of await cards().locator('p:first-of-type').allInnerTexts()) assert.match(text, /^3 BHK · Flat$/);
await page.locator('app-explore-page input').fill('Velachery');
await page.waitForTimeout(1200);
for (const text of await cards().locator('p:last-of-type').allInnerTexts()) assert.equal(text, 'Velachery');
assert.ok((await cards().count()) > 0);
await shot('results');

const withTour = cards().filter({ hasText: '360° view' }).first();
const title = await withTour.locator('h2').innerText();
await withTour.getByRole('button', { name: /Save home/ }).click();
await withTour.locator('a').click();
await page.locator('app-property-page').getByRole('heading', { name: title }).waitFor();
await shot('details');

await page.locator('app-property-page .tour').click();
await see('Drag to look around');
await shot('tour');
const before = await page.screenshot();
await page.mouse.move(300, 450); await page.mouse.down(); await page.mouse.move(60, 450, { steps: 12 }); await page.mouse.up();
await page.waitForTimeout(800);
assert.ok(!before.equals(await page.screenshot()), 'the 360 view must turn');
await shot('tour-turned');
await page.locator('app-tour-page ion-back-button').click();

await page.locator('app-property-page').getByRole('button', { name: 'Enquire' }).click();
await sheet().getByRole('button', { name: 'New here? Create an account' }).click();
await sheet().getByRole('button', { name: 'Create account' }).click();
await see('Enter a valid email address.', sheet());
await shot('sign-up-errors');
await sheet().locator('input[type=email]').fill(email);
await sheet().locator('input[type=password]').fill(password);
await sheet().getByRole('button', { name: 'Create account' }).click();

await see('Send an enquiry', sheet());
await sheet().getByRole('button', { name: 'Send enquiry' }).click();
await see('Enter a 10-digit mobile number.', sheet());
await sheet().locator('input[type=tel]').fill('+91 90000 00001');
await sheet().locator('ion-checkbox').click();
await shot('enquiry');
await sheet().getByRole('button', { name: 'Send enquiry' }).click();
await see('Enquiry sent', sheet());
await shot('enquiry-sent');
await sheet().getByRole('button', { name: 'Done' }).click();
await see(/You sent an enquiry on/);

await page.locator('app-property-page ion-back-button').click();
await page.waitForTimeout(600);
assert.equal(await page.locator('app-explore-page input').inputValue(), 'Velachery', 'search stays after going back');
await tab('Shortlist');
await see(title, page.locator('app-saved-page'));
await shot('saved');
await tab('Enquiries');
await see(title, page.locator('app-enquiries-page'));
await see('Contact number 9000000001');
await shot('enquiries');
await tab('Profile');
await see(email);

// A new start keeps the session, the filters and the saved home.
await page.reload();
await see(email);
await shot('profile');

if (mode === 'v1') {
  // An expired access token is swapped without the buyer noticing.
  const spoil = () => { const s = JSON.parse(sessionStorage.getItem('session')); sessionStorage.setItem('session', JSON.stringify({ ...s, accessToken: 'expired' })); return s.refreshToken; };
  const old = await page.evaluate(spoil);
  let refreshes = 0;
  page.on('request', (request) => { if (request.url().endsWith('/auth/refresh') && request.method() === 'POST') refreshes++; });
  await page.reload();
  await see(email);
  await tab('Enquiries');
  await see('Contact number 9000000001');
  assert.equal(refreshes, 1, 'parallel requests share one refresh');
  assert.notEqual(await page.evaluate(() => JSON.parse(sessionStorage.getItem('session')).refreshToken), old);
  await tab('Profile');
  console.log('  ok  expired token refreshed once');
}

// Wrong password, then a second sign-in.
await page.getByRole('button', { name: 'Log out' }).click();
await see('You are not logged in');
await tab('Shortlist');
if (mode === 'v1') await see('No saved homes yet', page.locator('app-saved-page'));
await tab('Profile');
await page.locator('app-profile-page').getByRole('button', { name: 'Log in' }).click();
await sheet().locator('input[type=email]').fill(email);
await sheet().locator('input[type=password]').fill('wrong-password');
await sheet().getByRole('button', { name: 'Log in', exact: true }).click();
await see('Wrong email or password.', sheet());
await sheet().locator('input[type=password]').fill(password);
await sheet().getByRole('button', { name: 'Log in', exact: true }).click();
await sheet().waitFor({ state: 'detached' });
await tab('Shortlist');
await see(title, page.locator('app-saved-page'));
console.log('  ok  log out, wrong password, log in, saved home is back');

// The listing's business has an expired plan: explain it and stay signed in.
await tab('Explore');
await page.locator('app-explore-page').getByRole('button', { name: 'Filters' }).click();
await sheet().getByRole('button', { name: 'Clear' }).click();
await sheet().getByRole('button', { name: 'Show homes' }).click();
await sheet().waitFor({ state: 'detached' });
await page.locator('app-explore-page input').fill('Ooty');
await see('Expired Business Flat');
assert.equal(await page.getByText('Waiting For Approval').count(), 0, 'pending homes stay hidden');
await cards().first().locator('a').click();
await page.locator('app-property-page').getByRole('button', { name: 'Enquire' }).click();
await sheet().locator('input[type=tel]').fill('9000000001');
await sheet().locator('ion-checkbox').click();
await sheet().getByRole('button', { name: 'Send enquiry' }).click();
await see(/expired plan/, sheet());
await sheet().getByRole('button', { name: 'Close' }).click();
await sheet().waitFor({ state: 'detached' });
await page.locator('app-property-page ion-back-button').click();
await page.waitForTimeout(600);
console.log('  ok  expired business is explained');

// Samples are labelled and can't be enquired about.
await page.locator('app-explore-page input').fill('Yercaud');
await see('Show Flat', cards().first());
await see('Sample', cards().first());
await cards().first().locator('a').click();
await see(/This is a sample/, page.locator('app-property-page'));
assert.equal(await page.getByRole('button', { name: 'Enquire' }).count(), 0);
await shot('sample');
await page.locator('app-property-page ion-back-button').click();
await page.waitForTimeout(600);

// Nothing found, then no connection.
await page.locator('app-explore-page input').fill('Nowhere at all');
await see('No homes match');
await page.getByRole('button', { name: 'Clear search and filters' }).click();
await cards().first().waitFor();
await context.setOffline(true);
await page.locator('app-explore-page input').fill('Porur');
await see(/No connection to the server/);
await shot('offline');
await context.setOffline(false);
await page.getByRole('button', { name: 'Try again' }).click();
await cards().first().waitFor();

await tab('Profile');
await page.locator('app-profile-page').getByRole('button', { name: 'தமிழ்' }).click();
await see('சுயவிவரம்');
await page.locator('ion-tab-button').first().click();
await shot('tamil-home');
await page.locator('ion-tab-button').nth(1).click();
await shot('tamil-explore');
await page.locator('app-explore-page .filters').click();
await shot('tamil-filters');
await sheet().locator('ion-footer ion-button').last().click();
await sheet().waitFor({ state: 'detached' });
await cards().filter({ hasText: '360°' }).first().locator('a').click();
await shot('tamil-details');

await browser.close();
assert.deepEqual(problems, []);
console.log(`Buyer journey passed (${mode}).`);
