import { test } from '@playwright/test';
import { HotelChocolatPage } from '../pages/HotelChocolatPage';

test('Job 1 - Ensure Homepage Loads (HTTP 200)', async ({ page }) => {
  const store = new HotelChocolatPage(page);
  await store.gotoHome();
  await store.pause(5);
});
