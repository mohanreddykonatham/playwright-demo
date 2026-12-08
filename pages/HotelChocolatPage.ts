import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class HotelChocolatPage extends BasePage {
  readonly searchInput: Locator;
  readonly addToBagBtn: Locator;
  readonly viewBagBtn: Locator;

  constructor(page: Page) {
    super(page);
    this.searchInput = page.getByPlaceholder(/search products, stories & more/i).first();
    this.addToBagBtn = page.getByTestId('atb-button');
    this.viewBagBtn = page.getByRole('button', { name: /View your Bag with \d+ item/i });
  }

  async gotoHome() {
    // 1. Block SalesManago popup scripts from loading if possible
    await this.page.route('**/*salesmanago*/**', (route) => route.abort());

    // 2. Auto-dismiss the "Accept Cookies" banner whenever it appears
    await this.page.addLocatorHandler(
      this.page.getByRole('button', { name: 'Accept Cookies' }),
      async (btn) => {
        await btn.click();
      }
    );

    // 3. Auto-remove ANY SalesManago popup (<smc-overlay-outer>) from the DOM so it is immediately hidden on any screen size
    const smcOverlay = this.page.locator('smc-overlay-outer').first();
    await this.page.addLocatorHandler(smcOverlay, async () => {
      await this.page.evaluate(() => {
        document.querySelectorAll('[id^="smc-v5-overlay"], smc-overlay-outer, smc-bg').forEach((el) => el.remove());
      });
    });

    const response = await this.page.goto('https://hotelchocolat.com');
    console.log(`Hotel Chocolat Homepage HTTP Status: ${response?.status()}`);
    await expect(this.page).toHaveTitle(/Hotel Chocolat/i);
  }

  async searchProduct(term: string) {
    await this.searchInput.fill(term);
    await this.searchInput.press('Enter');
    await expect(this.page.locator('[data-testid^="sf-product-tile-"]').first()).toBeVisible({ timeout: 15000 });
  }

  async selectFirstAndAddToCart(expectedText: string) {
    const allTiles = this.page.locator('[data-testid^="sf-product-tile-"]');
    const matchingTile = allTiles.filter({ hasText: new RegExp(expectedText, 'i') }).first();

    const targetTile = (await matchingTile.isVisible({ timeout: 3000 }).catch(() => false))
      ? matchingTile
      : allTiles.first();

    await expect(targetTile).toBeVisible({ timeout: 15000 });
    await targetTile.click();

    await expect(this.addToBagBtn).toBeVisible({ timeout: 15000 });
    await this.addToBagBtn.click();

    await expect(this.viewBagBtn).toBeVisible({ timeout: 15000 });
  }

  async openBagAndVerifySummary() {
    await this.viewBagBtn.click();
    await expect(this.page.getByText(/Shopping Bag \(\d+ Item/i)).toBeVisible({ timeout: 15000 });
    await expect.soft(this.page.locator('body')).toContainText(/£\d+\.\d{2}/);
  }

  async verifyNoSearchResults(invalidTerm: string) {
    await this.searchProduct(invalidTerm);
    // Hotel Chocolat displays recommended items underneath, so verify the "No results" message itself
    await expect(this.page.locator('body')).toContainText(/no results|couldn't find|0 results/i, {
      timeout: 15000,
    });
  }
}
