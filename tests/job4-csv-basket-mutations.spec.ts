import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { HotelChocolatPage } from '../pages/HotelChocolatPage';

const SCREENSHOT_DIR = path.resolve(__dirname, '../screenshots');

function loadSearchCsv() {
  const csvPath = path.resolve(__dirname, '../data/search-items.csv');
  const lines = fs.readFileSync(csvPath, 'utf-8').trim().split(/\r?\n/);
  return lines.slice(1).map((line) => {
    const [query, expectedTitle] = line.split(',').map((s) => s.trim());
    return { query, expectedTitle };
  });
}

test('Job 4 - Add Multiple CSV Items, +1, -1, and Delete from Basket', async ({ page }) => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const store = new HotelChocolatPage(page);
  const items = loadSearchCsv();
  const forceFailure = process.env.FORCE_FAILURE === 'true';

  await store.gotoHome();
  await store.showBanner('Step 1: Homepage Loaded (HTTP 200)');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-homepage-loaded.png') });
  await store.pause(3);

  for (let i = 0; i < items.length; i++) {
    await test.step(`Add CSV item ${i + 1}: ${items[i].query}`, async () => {
      await store.showBanner(`CSV Item ${i + 1}/${items.length}: Searching "${items[i].query}"`);
      await store.searchProduct(items[i].query);
      await store.pause(3);

      await store.showBanner(`Adding "${items[i].query}" to Basket`);
      await store.selectFirstAndAddToCart(items[i].expectedTitle);
      await store.pause(3);
    });
  }

  await store.showBanner('Opening Shopping Bag');
  await store.openBagDrawer();
  const initialTotal = await store.getBagCount();
  expect(initialTotal).toBe(items.length);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-csv-items-in-bag.png') });
  await store.pause(3);

  await test.step('Increase item quantity in basket by 1', async () => {
    await store.showBanner('Basket Mutation 1: Increasing Quantity (+1)');
    await store.increaseQuantityByOne();
    expect(await store.getBagCount()).toBe(initialTotal + 1);
    await store.pause(3);
  });

  await test.step('Reduce item quantity in basket by 1', async () => {
    await store.showBanner('Basket Mutation 2: Reducing Quantity (-1)');
    await store.reduceQuantityByOne();
    expect(await store.getBagCount()).toBe(initialTotal);
    await store.pause(3);
  });

  await test.step('Delete item from basket', async () => {
    await store.showBanner('Basket Mutation 3: Deleting Item from Basket');
    await store.deleteFirstItemFromBag();
    expect(await store.getBagCount()).toBeLessThan(initialTotal);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-after-basket-mutations.png') });
    await store.pause(3);
  });

  if (forceFailure) {
    await test.step('Forced Failure Demo Check', async () => {
      await store.showBanner('FORCED FAILURE DEMO: Intentional Assertion Mismatch!');
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-forced-failure-state.png') });
      expect(await store.getBagCount(), 'Forced failure demo triggered via workflow dropdown').toBe(999);
    });
  }

  await store.showBanner('Demo Complete: All Assertions Passed ✓');
});
