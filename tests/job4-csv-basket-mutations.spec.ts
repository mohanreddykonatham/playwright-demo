import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { HotelChocolatPage } from '../pages/HotelChocolatPage';

// Parse data/search-items.csv cleanly without needing external libraries
function loadSearchCsv() {
  const csvPath = path.resolve(__dirname, '../data/search-items.csv');
  const lines = fs.readFileSync(csvPath, 'utf-8').trim().split(/\r?\n/);
  return lines.slice(1).map((line) => {
    const [query, expectedTitle] = line.split(',').map((s) => s.trim());
    return { query, expectedTitle };
  });
}

test('Job 4 - Add Multiple CSV Items, +1, -1, and Delete from Basket', async ({ page }) => {
  const store = new HotelChocolatPage(page);
  const items = loadSearchCsv();

  await store.gotoHome();
  await store.pause(5);

  // 1. Add multiple items from search-items.csv into the same shopping bag
  for (let i = 0; i < items.length; i++) {
    await test.step(`Add CSV item ${i + 1}: ${items[i].query}`, async () => {
      await store.searchProduct(items[i].query);
      await store.pause(5);

      await store.selectFirstAndAddToCart(items[i].expectedTitle);
      await store.pause(5);
    });
  }

  // Open bag drawer and verify all CSV items are in the basket
  await store.openBagDrawer();
  const initialTotal = await store.getBagCount();
  expect(initialTotal).toBe(items.length);
  await store.pause(5);

  // 2. Add more in basket by 1 (+1)
  await test.step('Increase item quantity in basket by 1', async () => {
    await store.increaseQuantityByOne();
    expect(await store.getBagCount()).toBe(initialTotal + 1);
    await store.pause(5);
  });

  // 3. Reduce items in basket by 1 (-1)
  await test.step('Reduce item quantity in basket by 1', async () => {
    await store.reduceQuantityByOne();
    expect(await store.getBagCount()).toBe(initialTotal);
    await store.pause(5);
  });

  // 4. Delete an item from the basket
  await test.step('Delete item from basket', async () => {
    await store.deleteFirstItemFromBag();
    expect(await store.getBagCount()).toBeLessThan(initialTotal);
    await store.pause(5);
  });
});
