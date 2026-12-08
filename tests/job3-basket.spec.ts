import { test, expect } from '@playwright/test';
import { HotelChocolatPage } from '../pages/HotelChocolatPage';

test('Job 3 - Homepage + Search + Add to Basket', async ({ page }) => {
  const store = new HotelChocolatPage(page);
  await store.gotoHome();
  await store.pause(5);

  await store.searchProduct('Caramel');
  await store.pause(5);

  await store.selectFirstAndAddToCart('Caramel');
  await store.openBagDrawer();
  expect(await store.getBagCount()).toBe(1);
  await store.pause(5);
});
