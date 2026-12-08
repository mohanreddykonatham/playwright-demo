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
    await this.page.addLocatorHandler(
      this.page.getByRole('button', { name: 'Accept Cookies' }),
      async (btn) => {
        await btn.click();
      }
    );

    const response = await this.page.goto('https://hotelchocolat.com');
    console.log(`Hotel Chocolat Homepage HTTP Status: ${response?.status()}`);
    await expect(this.page).toHaveTitle(/Hotel Chocolat/i);
  }

  async dismissPromoIfPresent() {
    for (const frame of this.page.frames()) {
      const hasPromo = await frame.locator('text="10% OFF"').isVisible().catch(() => false);
      if (hasPromo) {
        const closeBtn = frame.locator('button[aria-label*="close" i], button, [role="button"]').first();
        if (await closeBtn.isVisible().catch(() => false)) {
          await closeBtn.click({ force: true }).catch(() => {});
        }
        await this.page.mouse.click(20, 20);
        await this.page.waitForTimeout(500);
        break;
      }
    }
  }

  async searchProduct(term: string) {
    await this.dismissPromoIfPresent();
    await this.searchInput.fill(term);
    await this.searchInput.press('Enter');
    await expect(this.page).toHaveURL(/search/i, { timeout: 15000 });
  }

  async selectFirstAndAddToCart(expectedText: string) {
    await this.dismissPromoIfPresent();

    const allTiles = this.page.locator('[data-testid^="sf-product-tile-"]');
    const matchingTile = allTiles.filter({ hasText: new RegExp(expectedText, 'i') }).first();

    const targetTile = (await matchingTile.isVisible({ timeout: 3000 }).catch(() => false))
      ? matchingTile
      : allTiles.first();

    await expect(targetTile).toBeVisible({ timeout: 15000 });
    await targetTile.click();

    await this.dismissPromoIfPresent();
    await expect(this.addToBagBtn).toBeVisible({ timeout: 15000 });
    await this.addToBagBtn.click();

    await expect(this.viewBagBtn).toBeVisible({ timeout: 15000 });
  }

  async openBagAndVerifySummary() {
    await this.viewBagBtn.click();
    await expect(this.page).toHaveURL(/bag|cart/i, { timeout: 15000 });
    // Soft assertions verify multiple UI details without stopping on the first check
    await expect.soft(this.page.locator('body')).toContainText(/£\d+\.\d{2}/);
    await expect.soft(this.page.locator('body')).toContainText(/Subtotal|Total|Your Bag/i);
  }

  async verifyNoSearchResults(invalidTerm: string) {
    await this.searchProduct(invalidTerm);
    const tileCount = await this.page.locator('[data-testid^="sf-product-tile-"]').count();
    expect(tileCount).toBe(0);
  }
}
