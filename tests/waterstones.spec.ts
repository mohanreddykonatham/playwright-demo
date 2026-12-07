import { test } from '@playwright/test';
import { WaterstonesPage } from '../pages/WaterstonesPage';
import searchItems from '../data/search-items.json';

test.describe('Waterstones Sequential Shopping Flow', () => {
  for (const item of searchItems) {
    test(`Search and add to basket: ${item.query}`, async ({ page }) => {
      const store = new WaterstonesPage(page);

      await store.gotoHome();
      await store.pause(5);

      await store.searchProduct(item.query);
      await store.pause(5);

      await store.selectFirstAndAddToCart(item.expectedTitle);
      await store.pause(5);
    });
  }
});
