import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class WaterstonesPage extends BasePage {
  readonly searchInput: Locator;
  readonly addToBasketBtn: Locator;

  constructor(page: Page) {
    super(page);
    this.searchInput = page.locator('input[name="term"]').first();
    this.addToBasketBtn = page.getByRole('button', { name: /add to basket/i }).first();
  }

  async gotoHome() {
    const response = await this.page.goto('https://waterstones.com');
    console.log(`Waterstones Homepage HTTP Status: ${response?.status()}`);

    const cookieBtn = this.page.locator('#onetrust-accept-btn-handler');
    if (await cookieBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await cookieBtn.click();
    }
    await expect(this.page).toHaveTitle(/Waterstones/i);
  }

  async searchProduct(term: string) {
    await this.searchInput.fill(term);
    await this.searchInput.press('Enter');
    // Wait for the search results URL or heading to appear
    await expect(this.page).toHaveURL(/search/i);
  }

   async selectFirstAndAddToCart(expectedText: string) {
    // Wait up to 15 seconds for the search page to finish loading and show the book link
    const bookLink = this.page.getByRole('link', { name: new RegExp(expectedText, 'i') }).first();
    await expect(bookLink).toBeVisible({ timeout: 15000 });
    await bookLink.click();

    // Wait up to 15 seconds for the product page and "Add to Basket" button to appear
    await expect(this.addToBasketBtn).toBeVisible({ timeout: 15000 });
    await this.addToBasketBtn.click();
  }

}
