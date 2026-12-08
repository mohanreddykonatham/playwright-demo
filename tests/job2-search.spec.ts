import { test } from '@playwright/test';
import { HotelChocolatPage } from '../pages/HotelChocolatPage';

test('Job 2 - Homepage + Product Search', async ({ page }) => {
  const store = new HotelChocolatPage(page);
  await store.gotoHome();
  await store.pause(5);

  await store.searchProduct('Truffles');
  await store.pause(5);
});
