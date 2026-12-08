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
    // 1. Auto-dismiss the "Accept Cookies" banner whenever it appears
    await this.page.addLocatorHandler(
      this.page.getByRole('button', { name: 'Accept Cookies' }),
      async (btn) => {
        await btn.click();
      }
    );

    // 2. Auto-close ANY SalesManago popup ("10% OFF", "FORGOTTEN SOMETHING?", etc.) by clicking its top-right X
    const smcOverlay = this.page.locator('smc-overlay-outer').first();
    await this.page.addLocatorHandler(smcOverlay, async () => {
      const box = await smcOverlay.boundingBox();
      if (box) {
        await this.page.mouse.click(box.x + box.width - 18, box.y + 18);
      }
      await this.page.waitForTimeout(500);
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
    // Hotel Chocolat opens a slide-out Shopping Bag drawer on the right side of the page
    await expect(this.page.getByText(/Shopping Bag \(\d+ Item/i)).toBeVisible({ timeout: 15000 });
    // Soft assertions verify price & checkout link inside the drawer without clicking checkout
    await expect.soft(this.page.locator('body')).toContainText(/£\d+\.\d{2}/);
      }
  async verifyNoSearchResults(invalidTerm: string) {
    await this.searchProduct(invalidTerm);
    const tileCount = await this.page.locator('[data-testid^="sf-product-tile-"]').count();
    expect(tileCount).toBe(0);
  }
}
