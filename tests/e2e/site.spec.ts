import { expect, test } from '@playwright/test';

test.beforeEach(({ page }) => {
  page.on('pageerror', (e) => { throw e; });
  page.on('console', (m) => { if (m.type() === 'error') throw new Error(m.text()); });
});

const PAGES = ['', 'intervals/', 'chords/', 'first-position-etudes/', 'first-position-etudes/aura-lee/', 'singing/', 'singing/fry-scream/'];

for (const path of PAGES) {
  test(`/${path} fits the screen`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test('explorer changes key, shape and position, and keeps them in the link', async ({ page }) => {
  await page.goto('');
  await expect(page.locator('h1')).toHaveText('A natural minor');
  await page.getByRole('button', { name: 'C♯', exact: true }).click();
  await page.getByLabel('Scale, mode or arpeggio').selectOption('major');
  await expect(page.locator('h1')).toHaveText('D♭ major');
  await page.getByRole('button', { name: /^Frets/ }).first().click();
  await expect(page.locator('.note[data-dim]').first()).toBeAttached();
  await page.reload();
  await expect(page.locator('h1')).toHaveText('D♭ major');
  await expect(page.locator('.note[data-dim]').first()).toBeAttached();
});

test('playing a scale lights notes, then stops by itself', async ({ page }) => {
  await page.goto('?root=A&shape=arp-minor');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('.note[data-active]')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible({ timeout: 8000 });
  await expect(page.locator('.note[data-active]')).toHaveCount(0);
});

test('arrow keys move along the neck', async ({ page }) => {
  await page.goto('?root=A&shape=minor-pentatonic');
  await page.locator('[data-note="0:5"]').click();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-note="0:8"]')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('[data-note="1:7"]')).toBeFocused();
});

test('tuning carries from the neck to chords', async ({ page }) => {
  await page.goto('');
  await page.getByLabel('Tuning', { exact: true }).selectOption('drop-d');
  await page.goto('chords/');
  await expect(page.getByLabel('Tuning', { exact: true })).toHaveValue('drop-d');
});

test('chord voicing selection updates the neck', async ({ page }) => {
  await page.goto('chords/?root=G');
  await expect(page.locator('.neck')).toHaveAttribute('aria-label', /3 2 0 0 0 3/);
  await page.locator('.voicing').nth(1).click();
  await expect(page.locator('.neck')).not.toHaveAttribute('aria-label', /3 2 0 0 0 3/);
});

test('etude plays, loops one bar and seeks', async ({ page }) => {
  await page.goto('first-position-etudes/aura-lee/');
  await expect(page.locator('.score[data-ready]')).toBeVisible();
  await expect(page.locator('.score-bar')).toHaveCount(16);
  await expect(page.locator('.neck')).toHaveCount(0);
  await page.getByRole('button', { name: 'Show on neck' }).click();
  await page.getByRole('button', { name: 'Go to bar 3' }).click();
  await expect(page.locator('.neck')).toHaveAttribute('aria-label', 'Notes in bar 3');
  await page.getByRole('button', { name: 'Loop', exact: true }).click();
  await page.getByLabel('Loop to bar').selectOption('0');
  await page.getByLabel('Tempo').fill('140');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.waitForTimeout(5000);
  await expect(page.locator('.neck')).toHaveAttribute('aria-label', 'Notes in bar 1');
  await expect(page.locator('.score-cursor')).toBeVisible();
  await page.getByRole('button', { name: 'Pause' }).click();
});

test('open strings stay visible and clickable, in both hand settings', async ({ page }) => {
  await page.goto('?root=A&shape=minor');
  await page.locator('[data-note="0:0"]').click({ timeout: 3000 });
  await page.getByLabel('Left-handed').check();
  await page.locator('[data-note="0:0"]').click({ timeout: 3000 });
});

test('the neck stays in view while a long etude plays', async ({ page }) => {
  await page.goto('first-position-etudes/aura-lee/');
  await page.getByRole('button', { name: 'Show on neck' }).click();
  await page.getByRole('button', { name: 'Go to bar 15' }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('.score-cursor')).toBeInViewport({ ratio: 0.9 });
  await expect(page.locator('.neck')).toBeInViewport({ ratio: 0.9 });
});

test('a shared link shows which position is chosen', async ({ page }) => {
  await page.goto('?root=A&shape=minor&pos=10');
  await expect(page.locator('.positions [aria-pressed="true"]')).toBeInViewport({ ratio: 0.95 });
});

test('the fry scream picture follows the step being read', async ({ page }) => {
  await page.goto('singing/fry-scream/');
  await expect(page.locator('.voice-stage[data-state="ready"]')).toBeVisible({ timeout: 20_000 });
  const picture = page.locator('.voice-stage canvas');
  await expect(picture).toHaveAttribute('aria-label', /stacked lines/);
  await page.getByRole('link', { name: 'Find your vocal fry' }).click();
  await expect(picture).toHaveAttribute('aria-label', /in fry/);
  await expect(page.locator('.stage-caption')).toHaveText('Vocal fry, in slow motion');
  await expect(page.locator('#fry h2')).toBeInViewport();
  await expect(picture).toBeInViewport({ ratio: 0.9 });
  await page.getByRole('button', { name: 'Hum', exact: true }).click();
  await expect(page.locator('.stage-caption')).toHaveText('Buzzing: a hum, in slow motion');
});

test('step 7 plays each sound, and the folds follow it', async ({ page }) => {
  await page.goto('singing/fry-scream/');
  await expect(page.locator('.voice-stage[data-state="ready"]')).toBeVisible({ timeout: 20_000 });
  await page.getByRole('link', { name: 'Open, airy, buzzing, shut' }).click();
  const caption = page.locator('.stage-caption');
  await expect(caption).toContainText('Airy');
  for (const [name, says] of [['Open', 'Open'], ['Buzzing', 'Buzzing'], ['Shut', 'Shut']] as const) {
    await page.locator('#glottis').getByRole('button', { name }).click();
    await expect(caption).toContainText(says);
  }
  await page.locator('#glottis').getByRole('button', { name: 'Slide' }).click();
  await expect(caption).toContainText('Airy');
  await expect(caption).toContainText('Buzzing');
});

test('the squeeze step shows too loose, held and too tight', async ({ page }) => {
  await page.goto('singing/fry-scream/');
  await expect(page.locator('.voice-stage[data-state="ready"]')).toBeVisible({ timeout: 20_000 });
  await page.getByRole('link', { name: 'Add a gentle squeeze' }).click();
  const caption = page.locator('.stage-caption');
  await expect(caption).toContainText('Vocal fry');
  await expect(page.locator('#squeeze').getByRole('button', { name: 'Held gently' })).toHaveAttribute('aria-pressed', 'true');
  for (const name of ['Too loose', 'Too tight']) {
    await page.locator('#squeeze').getByRole('button', { name }).click();
    await expect(caption).toContainText(name);
  }
});

test('the AI disclaimer comes before everything else in the article', async ({ page }) => {
  await page.goto('singing/fry-scream/');
  const notice = page.locator('.ai-notice');
  await expect(notice).toContainText('This article is AI-generated');
  await expect(notice).toBeInViewport({ ratio: 1 });
  const [a, b, c] = await Promise.all(['.ai-notice', '.voice-stage', 'h1'].map((s) => page.locator(s).boundingBox()));
  expect(a!.y + a!.height).toBeLessThanOrEqual(Math.min(b!.y, c!.y) + 1);
});

test('every citation leads to a source', async ({ page }) => {
  await page.goto('singing/fry-scream/');
  const links = await page.locator('.claims sup a').evaluateAll((all) => all.map((a) => a.getAttribute('href')!));
  expect(links.length).toBeGreaterThan(20);
  for (const href of new Set(links)) await expect(page.locator(href)).toHaveCount(1);
});

test('the guide still reads without WebGL', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  page.removeAllListeners('console');
  await page.goto('singing/fry-scream/');
  await expect(page.locator('.stage-note')).toContainText('cannot show the 3D picture');
  await expect(page.locator('.voice-step')).toHaveCount(12);
});
