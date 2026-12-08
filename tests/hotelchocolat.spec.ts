import { test, expect } from '@playwright/test';
import { HotelChocolatPage } from '../pages/HotelChocolatPage';
import searchItems from '../data/search-items.json';

test.describe('Hotel Chocolat Comprehensive E2E Demo Suite', () => {
  // 1. Parameterized Positive Shopping Flows (Pass)
  for (const item of searchItems) {
    test(`Positive Flow - Search, Add & Verify Bag: ${item.query}`, async ({ page }) => {
      const store = new HotelChocolatPage(page);

      await test.step('1. Open Homepage & Verify HTTP 200', async () => {
        await store.gotoHome();
        await store.pause(5);
      });

      await test.step(`2. Search for "${item.query}"`, async () => {
        await store.searchProduct(item.query);
        await store.pause(5);
      });

      await test.step('3. Select Product & Add to Bag', async () => {
        await store.selectFirstAndAddToCart(item.expectedTitle);
        await store.pause(5);
      });

      await test.step('4. View Bag & Verify Price/Summary (Non-Committal)', async () => {
        await store.openBagAndVerifySummary();
        await store.pause(5);
      });
    });
  }

  // 2. Negative Boundary Test (Pass - confirms graceful handling of invalid search)
  test('Negative Flow - Invalid Search Returns Zero Products', async ({ page }) => {
    const store = new HotelChocolatPage(page);

    await test.step('1. Open Homepage', async () => {
      await store.gotoHome();
      await store.pause(5);
    });

    await test.step('2. Search Nonsense Term & Assert 0 Results', async () => {
      await store.verifyNoSearchResults('xyznonexistentchocolate999');
      await store.pause(5);
    });
  });

  // 3. Controlled Failure Demo (Triggered via GitHub Actions dropdown)
  test('Intentional Fail Demo - Verify Failure Reporting & Video Capture', async ({ page }) => {
    test.skip(process.env.INCLUDE_FAIL_DEMO !== 'true', 'Skipped unless include_fail_demo is set to true');

    const store = new HotelChocolatPage(page);
    await store.gotoHome();
    // Intentionally assert a wrong title to demonstrate failure video & trace capture
    await expect(page).toHaveTitle(/Impossible Wrong Store Title/i, { timeout: 5000 });
  });
});
