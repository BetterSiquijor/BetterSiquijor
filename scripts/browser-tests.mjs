import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';

const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
});
const screenshots = process.env.BS_SCREENSHOTS;
const errors = [];
const ferry = '/services/tourism/ferries';
const events = '/services/tourism/events';
const notice = 'cgs-siquijor-aleson-cancelled-2027-01-01';
const fixed = new Date('2027-01-02T08:15:00+08:00');
let server;
async function context(width, lang, theme, offline = false) {
  const ctx = await browser.newContext({
    baseURL: server.resolvedUrls.local[0],
    viewport: { width, height: 850 },
    isMobile: width < 600,
    hasTouch: width < 600,
    timezoneId: 'America/Los_Angeles',
    locale: 'en-US',
    colorScheme: theme,
    serviceWorkers: offline ? 'allow' : 'block',
  });
  ctx.setDefaultTimeout(10000);
  ctx.on('page', page =>
    page.on('pageerror', error => errors.push(error.message))
  );
  await ctx.addInitScript(language => {
    if (location.hostname !== '127.0.0.1') return;
    const original = window.fetch;
    window.fetch = (url, ...rest) =>
      new URL(url.url || url, location.href).origin === location.origin
        ? original(url, ...rest)
        : Promise.reject(new TypeError('External feeds disabled in tests'));
    localStorage.setItem('i18nextLng', language);
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async text => {
          window.copied = text;
        },
      },
    });
    Object.defineProperty(navigator, 'canShare', {
      value: data => language === 'en' && data.files?.[0]?.type === 'image/png',
    });
    Object.defineProperty(navigator, 'share', {
      value: async data => {
        window.shared = data;
      },
    });
  }, lang);
  return ctx;
}
async function layout(page, name) {
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  assert(overflow <= 1, name + ' overflows by ' + overflow + 'px');
  if (screenshots)
    await page.screenshot({ path: screenshots + '/' + name + '.png' });
}
async function offlineTest() {
  const ctx = await context(390, 'ceb', 'dark', true);
  const home = await ctx.newPage();
  await home.goto('/');
  await home.waitForFunction(() => !!navigator.serviceWorker.controller, null, {
    timeout: 30000,
  });
  await ctx.setOffline(true);
  await home
    .locator('main a[href="' + ferry + '"]')
    .first()
    .click();
  await home.locator('input[type=date]').waitFor();
  await home.close();
  for (const [path, selector] of [
    ['/', '#today-heading'],
    ['/hotlines?municipality=Maria', '#hotline-municipality'],
    ['/barangays', '#brgy-hub-town'],
    [ferry + '?date=2027-01-01', 'input[type=date]'],
    ['/services/citizen-services/brownouts', 'main select'],
    [events, 'button[aria-current=date]'],
    ['/updates#' + notice, '#' + notice],
    ['/search?q=barko', '#portal-search'],
    ['/readiness', '#main-content h1'],
  ]) {
    const tab = await ctx.newPage();
    await tab.goto(path);
    await tab.locator(selector).first().waitFor();
    assert.equal(await tab.locator('html').getAttribute('lang'), 'ceb');
    if (path.startsWith('/hotlines'))
      assert.equal(await tab.locator(selector).inputValue(), 'Maria');
    assert(
      !(await tab.getByText('This view could not be loaded').count()),
      path
    );
    await tab.close();
  }
  await ctx.close();
  console.log('Offline first visit, navigation and fresh tabs passed.');
}
async function journeys(width, lang, theme) {
  const ctx = await context(width, lang, theme);
  const page = await ctx.newPage();
  const ceb = lang === 'ceb';
  const tag = width + '-' + lang + '-' + theme;
  await page.clock.setFixedTime(fixed);
  await page.goto('/');
  await page.locator('#government-hub-heading').waitFor();
  await page.locator('#today-heading').waitFor();
  const govAboveToday = await page.evaluate(() => {
    const gov = document
      .querySelector('#government-hub-heading')
      ?.getBoundingClientRect().top;
    const today = document
      .querySelector('#today-heading')
      ?.getBoundingClientRect().top;
    return typeof gov === 'number' && typeof today === 'number' && gov < today;
  });
  assert(govAboveToday, 'Government hub must appear above Today section');
  for (const href of [
    '/government',
    '/audits',
    '/projects',
    '/procurement',
    '/zonal-values',
    '/elections',
    '/waterways',
    '/verify',
    '/government/sources',
    '/about',
  ]) {
    assert(
      (await page.locator(`main a[href="${href}"]`).count()) > 0,
      'Home main missing direct link to ' + href
    );
  }
  assert.equal(await page.locator('html').getAttribute('lang'), lang);
  assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
  assert(
    !(await page.locator('#latest-updates a[href*="2027-01-01"]').count())
  );
  await layout(page, 'home-' + tag);
  await page.locator('a[href="/#my-area"]').click();
  await page.locator('#my-area-town').selectOption('Maria');
  await page.locator('#my-area-barangay').selectOption({ index: 1 });
  await page
    .locator('#my-area-town')
    .locator('xpath=ancestor::form')
    .getByRole('button')
    .click();
  await page
    .locator('#latest-updates p')
    .filter({ hasText: 'Maria' })
    .waitFor();
  const today = page.locator('section[aria-labelledby=today-heading]');
  assert.match(await today.innerText(), /2026/);
  assert.equal(
    await today.locator('a[href*="hotlines"]').getAttribute('href'),
    '/hotlines?municipality=Maria'
  );
  assert.match(
    await today.locator('a[href*="brownouts"]').getAttribute('href'),
    /town=Maria&barangay=./
  );
  assert.equal(await today.locator('select').inputValue(), 'Maria');
  assert.equal(new URL(page.url()).hash, '#today-heading');
  await page.locator('#hero-search').fill('barko pa dumaguete');
  await page.locator('.island-search a').first().click();
  await page.locator('input[type=date]').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('to'), 'Dumaguete');
  await page.goto('/search?q=ferry+tomorrow');
  const first = page.locator('main a:has(h2)').first();
  assert.equal(await first.getAttribute('href'), ferry + '?date=2027-01-03');
  await page.locator('#portal-search').fill('walay kuryente sa Maria');
  await page.locator('main a[href*="brownouts?town=Maria"]').first().waitFor();
  assert.match(await first.getAttribute('href'), /brownouts\?town=Maria/);
  await page
    .locator('#portal-search')
    .fill('barko gikan sa Dumaguete pa Siquijor ugma');
  await page
    .locator('main a[href*="from=Dumaguete&to=Siquijor"]')
    .first()
    .waitFor();
  assert.equal(
    await first.getAttribute('href'),
    ferry + '?from=Dumaguete&to=Siquijor&date=2027-01-03'
  );
  await first.click();
  await page
    .getByRole('button', {
      name: ceb ? 'I-save ang ruta' : 'Save route',
      exact: true,
    })
    .click();
  await page.reload();
  await page
    .locator('a[href="' + ferry + '?from=Dumaguete&to=Siquijor"]')
    .first()
    .click();
  await page.waitForFunction(
    () => document.querySelector('input[type=date]')?.value === '2027-01-02'
  );
  assert.equal(
    await page.locator('input[type=date]').inputValue(),
    '2027-01-02'
  );
  await layout(page, 'ferries-' + tag);
  await page.goto('/');
  await today.getByText('Dumaguete → Siquijor').waitFor();
  assert.match(await today.innerText(), /9:20 AM/);
  await today.locator('a[href*="from=Dumaguete"]').click();
  await page
    .getByRole('button', {
      name: ceb ? 'Tangtanga ang ruta' : 'Remove saved route',
      exact: true,
    })
    .click();
  await page
    .getByRole('button', {
      name: ceb ? 'I-save ang ruta' : 'Save route',
      exact: true,
    })
    .waitFor();
  await page.goto(events + '?town=Maria');
  await page
    .getByText(/Pisay · Negros Island Region/)
    .first()
    .waitFor();
  assert.doesNotMatch(
    await page.locator('#main-content').innerText(),
    /Aleson/
  );
  await layout(page, 'calendar-' + tag);
  await page
    .getByRole('button', { name: ceb ? 'Miaging bulan' : 'Previous month' })
    .click();
  await page.getByRole('heading', { name: /2026/ }).first().waitFor();
  await page.goto(events + '?day=2026-11-07');
  await page
    .getByText(ceb ? 'Milabay' : 'Past', { exact: false })
    .first()
    .waitFor();
  assert.match(await page.locator('#main-content').innerText(), /Pisay/);
  await page.goto(events + '?q=Healing');
  await page.getByText('Siquijor Healing Festival', { exact: true }).waitFor();
  await page.goto('/updates?period=past&town=Siquijor#' + notice);
  const article = page.locator('#' + notice);
  await article.waitFor();
  assert.match(
    await article.innerText(),
    ceb ? /Milabay nga pahibalo/ : /Past notice/
  );
  await layout(page, 'updates-' + tag);
  await article
    .getByRole('button', { name: ceb ? 'Kopyaha ang link' : 'Copy link' })
    .click();
  const link = 'https://bettersiquijor.org/updates#' + notice;
  assert.equal(await page.evaluate(() => window.copied), link);
  await article
    .getByRole('button', { name: ceb ? 'Ipaambit' : 'Share', exact: true })
    .click();
  await page.waitForFunction(() => !!window.shared);
  assert.equal(await page.evaluate(() => window.shared.url), link);
  assert.equal(
    await page.evaluate(() => !!window.shared.files?.[0]?.size),
    !ceb
  );
  const download = page.waitForEvent('download');
  await article
    .getByRole('button', { name: ceb ? 'I-save ang hulagway' : 'Save image' })
    .click();
  const file = await download;
  const png = await readFile(await file.path());
  assert.equal(png.toString('ascii', 1, 4), 'PNG');
  assert.equal(png.readUInt32BE(16), 1080);
  assert.match(file.suggestedFilename(), new RegExp(lang + '[.]png$'));
  if (screenshots) await writeFile(screenshots + '/card-' + lang + '.png', png);
  await page.locator('#updates-period').selectOption('open');
  await page.locator('#dumanhog-bridge-closure-2026-12').waitFor();
  assert.equal(await article.count(), 0);
  await ctx.close();
  console.log(
    'Search, saved routes, personalized home, calendar, advisories and sharing passed',
    tag
  );
}
async function exceptions() {
  const ctx = await context(390, 'en', 'light');
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2027-01-01T08:15:00+08:00'));
  await page.goto('/');
  await page
    .locator('#latest-updates a[href="/updates#' + notice + '"]')
    .waitFor();
  await page.locator('a[href="/updates?period=scheduled"]').click();
  await page.locator('#' + notice).waitFor();
  assert.equal(
    await page.locator('#dumanhog-bridge-closure-2026-12').count(),
    0
  );
  await page.goto(ferry + '?from=Larena&to=Samboan');
  await page.getByText('Check advisory', { exact: true }).waitFor();
  assert.equal(
    await page
      .getByText('Next listed sailing today:', { exact: false })
      .count(),
    0
  );
  await page.goto(ferry + '?from=Siquijor&to=Dumaguete');
  await page.locator('main article').first().waitFor();
  assert.doesNotMatch(
    (await page.locator('main article').allInnerTexts()).join(' '),
    /Aleson/
  );
  await page.evaluate(() => {
    localStorage.setItem(
      'bettersiquijor.routes.v1',
      '[null,{},{"from":"unknown","to":"Larena"}]'
    );
    localStorage.setItem(
      'bettersiquijor.homeArea.v1',
      '{"municipality":"unknown"}'
    );
  });
  await page.goto('/');
  await page.locator('#my-area-town').waitFor();
  assert.equal(await page.locator('main a[href*="from=unknown"]').count(), 0);
  await page.goto(ferry + '?from=Larena&to=Samboan&date=2027-02-31');
  await page.locator('input[type=date]').waitFor();
  assert.equal(
    await page.locator('input[type=date]').inputValue(),
    '2027-01-01'
  );
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error('Storage disabled');
    };
  });
  await page.getByRole('button', { name: 'Save route', exact: true }).click();
  await page.getByText('Could not save changes.', { exact: false }).waitFor();
  await page.goto(events + '?day=2025-05-30&town=Lazi');
  await page.getByText('Kadiwa sa Siquijor', { exact: true }).waitFor();
  await page.goto(events + '?day=2027-05-30&town=Lazi');
  await page.getByText('No dated entries for this selection.').waitFor();
  await page.goto(events + '?period=2028-02');
  await page.getByRole('button', { name: /Feb 29, 2028/ }).waitFor();
  await ctx.close();
  console.log(
    'Cancellation flags, invalid dates, storage failures, historical events and leap day passed.'
  );
}
async function mapTest() {
  const ctx = await context(1200, 'en', 'light');
  const page = await ctx.newPage();
  await page.clock.install({ time: new Date('2026-12-29T23:59:30+08:00') });
  await page.goto('/map?municipality=Larena');
  const toggle = page.getByRole('button', { name: /Advisories & updates/ });
  const count = Number((await toggle.innerText()).match(/\d+/)[0]);
  await page.clock.fastForward(60000);
  await page
    .getByRole('button', {
      name: new RegExp('Advisories & updates.*' + (count - 1)),
    })
    .waitFor();
  const poi = page.getByRole('button', { name: /Points of Interest \(OSM/ });
  await poi.click();
  await page
    .locator('button[aria-pressed=true]')
    .filter({ hasText: /Points of Interest.*[0-9]/ })
    .first()
    .waitFor();
  await page.goto('/places?q=Sincero');
  await page.locator('#poi-search').waitFor();
  await page
    .getByText(/Radyo Sincero/)
    .first()
    .waitFor();
  await ctx.close();
  console.log('Island map expiry and local place loading passed.');
}
async function boundaries() {
  const ctx = await context(390, 'en', 'light');
  const page = await ctx.newPage();
  await page.clock.install({ time: new Date('2026-12-31T23:59:30+08:00') });
  await page.goto('/updates#' + notice);
  const article = page.locator('#' + notice);
  await article.getByText('Upcoming', { exact: true }).waitFor();
  await page.clock.fastForward(60000);
  await article.getByText('Current period', { exact: true }).waitFor();
  await page.clock.fastForward(86400000);
  await article.getByText('Past notice', { exact: true }).waitFor();
  await ctx.close();
  console.log('Manila midnight transitions passed.');
}
async function bettergovExplorers() {
  for (const [width, lang, theme] of [
    [1280, 'en', 'light'],
    [390, 'ceb', 'dark'],
  ]) {
    const ctx = await context(width, lang, theme);
    const page = await ctx.newPage();
    const tag = width + '-' + lang + '-' + theme;

    for (const [path, waitPattern] of [
      ['/audits', /COA|Audit/i],
      ['/projects', /762|DPWH/i],
      ['/procurement', /12,048|PhilGEPS/i],
      ['/zonal-values', /4,584|Zonal/i],
      ['/elections', /618|Congress|Kongreso/i],
      ['/barangays', /134/],
      ['/hazards', /11,399/],
      ['/essentials', /HOTOSM|ATM/i],
      ['/services/health/hospitals', /HOTOSM/i],
      ['/gateways', /HOTOSM/i],
      ['/government/municipalities/compare', /Enrique Villanueva/],
    ]) {
      await page.goto(path);
      await page.locator('#main-content h1').first().waitFor();
      await page
        .locator('#main-content')
        .getByText(waitPattern)
        .first()
        .waitFor({ timeout: 10000 });
      assert(
        !(await page.getByText('This view could not be loaded').count()),
        'Failed to load ' + path
      );
      await layout(page, path.replace(/\W+/g, '_') + '-' + tag);
    }

    // Verify new boundary overlay and DPWH layer toggle on /map
    await page.goto('/map');
    await page.locator('#island-map-boundaries').selectOption('municipal');
    await page.locator('#island-map-boundaries').selectOption('barangay');
    const dpwhBtn = page.getByRole('button', { name: /DPWH/i });
    await dpwhBtn.click();
    await page
      .locator('button[aria-pressed=true]')
      .filter({ hasText: /DPWH.*[0-9]/ })
      .first()
      .waitFor();
    await layout(page, 'map-upgraded-' + tag);

    await ctx.close();
  }
  console.log(
    'BetterGov explorers, boundaries, building exposure, and map upgrades passed.'
  );
}
try {
  server = await preview({
    preview: { host: '127.0.0.1', port: 48132, strictPort: false },
  });
  await offlineTest();
  await boundaries();
  await exceptions();
  await mapTest();
  await bettergovExplorers();
  for (const args of [
    [390, 'en', 'light'],
    [360, 'ceb', 'dark'],
    [1366, 'en', 'dark'],
    [1280, 'ceb', 'light'],
  ])
    await journeys(...args);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server?.close();
}
