import { expect, expectNoHorizontalOverflow, onboard, stubAi, test } from './fixtures';

const MODELS = [
  { id: 'animal-cell', title: 'Animal cell', part: 'Mitochondria', fn: /aerobic respiration/ },
  { id: 'plant-cell', title: 'Plant cell', part: 'Cell wall', fn: /cellulose/ },
  { id: 'dna', title: 'DNA double helix', part: 'Adenine (A)', fn: /pairs with thymine/ },
  { id: 'chloroplast', title: 'Chloroplast', part: 'Grana (thylakoid stacks)', fn: /light-dependent/ },
  { id: 'mitochondrion', title: 'Mitochondrion', part: 'Cristae (inner membrane)', fn: /surface area/ },
  { id: 'bacteriophage', title: 'Bacteriophage (virus)', part: 'Tail fibres', fn: /receptors/ },
  { id: 'neuron', title: 'Neuron (nerve cell)', part: 'Myelin sheath', fn: /insulation/ },
];

test.beforeEach(async ({ page }) => {
  await onboard(page);
  await stubAi(page);
});

test('3D gallery lists all 7 models and fits the screen', async ({ page }) => {
  await page.goto('/models');
  await expect(page.getByRole('heading', { level: 1, name: '3D Models' })).toBeVisible();
  for (const m of MODELS) await expect(page.getByRole('link', { name: new RegExp(m.title.replace(/[()]/g, '\\$&')) })).toBeVisible();
  await expect(page.locator('.model-card')).toHaveCount(7);
  await expectNoHorizontalOverflow(page);
});

for (const m of MODELS) {
  test(`3D model "${m.title}" renders a canvas and the parts list explains each part`, async ({ page }) => {
    await page.goto(`/models/${m.id}`);
    await expect(page.getByRole('heading', { level: 1, name: m.title })).toBeVisible();
    const viewer = page.getByRole('img', { name: new RegExp(`^3D model: ${m.title.replace(/[()]/g, '\\$&')}`) });
    const canvas = viewer.locator('canvas');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    expect(box && box.width > 100 && box.height > 100, 'canvas has a real size').toBe(true);
    await page.getByRole('button', { name: m.part, exact: true }).click();
    await expect(page.getByRole('button', { name: m.part, exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.part-info')).toContainText(m.fn);
    await expectNoHorizontalOverflow(page);
  });
}

test('tapping the model canvas does not throw and dragging orbits', async ({ page }) => {
  await page.goto('/models/animal-cell');
  const canvas = page.locator('.viewer3d canvas');
  await expect(canvas).toBeVisible();
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 20, { steps: 5 });
  await page.mouse.up();
  await canvas.click({ position: { x: box.width / 2, y: box.height / 2 } });
});

test('unknown model id shows a not-found message', async ({ page }) => {
  await page.goto('/models/not-a-model');
  await expect(page.getByText("We couldn't find that model.")).toBeVisible();
});

test('topics link to their 3D models, and Home shows the 3D DNA hero', async ({ page }) => {
  await page.goto('/topics/dna');
  await page.getByRole('link', { name: '🧊 View 3D model: DNA double helix' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'DNA double helix' })).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'Rotating 3D model of a DNA double helix' }).locator('canvas')).toBeVisible();
  await page.getByRole('link', { name: '🧊 Explore 3D models →' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '3D Models' })).toBeVisible();
});

test('Enzyme lab shows a live 3D enzyme that reflects denaturation', async ({ page }) => {
  await page.goto('/labs/enzyme');
  const viewer = page.getByRole('img', { name: /3D enzyme and substrate/ });
  await expect(viewer.locator('canvas')).toBeVisible();
  await page.getByLabel(/Temperature/).fill('60');
  await expect(viewer).toHaveAttribute('aria-label', /active site is misshapen/);
});
