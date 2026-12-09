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
    // 1. Block both SalesManago & Intent marketing popup scripts from loading
    await this.page.route('**/*{salesmanago,intentclient}*/**', (route) =>
      route.abort()
    );

    // 2. Auto-dismiss the "Accept Cookies" banner whenever it appears
    await this.page.addLocatorHandler(
      this.page.getByRole('button', { name: 'Accept Cookies' }),
      async (btn) => {
        await btn.click();
      }
    );

    // 3. Auto-remove ANY SalesManago (<smc-overlay-outer>) or Intent ([class*="intent-"]) overlay from DOM
    const promoOverlay = this.page
      .locator('smc-overlay-outer, [class*="intent-"][class*="backdrop"]')
      .first();
    await this.page.addLocatorHandler(promoOverlay, async () => {
      await this.page.evaluate(() => {
        document
          .querySelectorAll('[id^="smc-v5-overlay"], smc-overlay-outer, smc-bg, [class*="intent-"]')
          .forEach((el) => el.remove());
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

     async openBagDrawer() {
    const clickedToast = await this.viewBagBtn
      .click({ timeout: 3000 })
      .then(() => true)
      .catch(() => false);

    if (!clickedToast) {
      const headerBagBtn = this.page
        .locator('header button[aria-label*="Bag" i], header a[aria-label*="Bag" i], [data-testid*="bag" i]')
        .first();
      if (await headerBagBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await headerBagBtn.click();
      } else {
        await this.page.goto('https://hotelchocolat.com');
      }
    }

    // Wait for either the slide-out bag drawer or the /uk/bag page to show Checkout
    await expect(this.page.getByText(/Checkout/i).first()).toBeVisible({ timeout: 15000 });
  }

  async getBagCount(): Promise<number> {
    // 1. Check the header bag button aria-label (e.g., "Bag with 3 items")
    const bagLabel = await this.page
      .locator('header [aria-label*="Bag" i], [role="dialog"] >> text=/\\(\\d+\\s*Item/i')
      .first()
      .getAttribute('aria-label')
      .catch(() => null);

    if (bagLabel) {
      const match = bagLabel.match(/(\d+)/);
      if (match) return parseInt(match[1], 10);
    }

    // 2. Fallback: read any "(X Item(s))" text visible on the page or drawer
    const itemText = await this.page
      .getByText(/\(\d+\s*Item/i)
      .first()
      .innerText({ timeout: 3000 })
      .catch(() => '');
    const textMatch = itemText.match(/\((\d+)/);
    return textMatch ? parseInt(textMatch[1], 10) : 0;
  }

  async increaseQuantityByOne() {
    const beforeCount = await this.getBagCount();
    const bagDrawer = this.page.locator('[role="dialog"]').first();
    const plusBtn = bagDrawer
      .locator('button[aria-label*="increase" i], button:has-text("+")')
      .last();
    await expect(plusBtn).toBeVisible({ timeout: 10000 });
    await plusBtn.click();
    await expect.poll(async () => await this.getBagCount(), { timeout: 15000 }).toBe(beforeCount + 1);
  }

  async reduceQuantityByOne() {
    const beforeCount = await this.getBagCount();
    const bagDrawer = this.page.locator('[role="dialog"]').first();
    const minusBtn = bagDrawer
      .locator('button[aria-label*="decrease" i]:not([disabled]), button:has-text("-"):not([disabled]), button:has-text("−"):not([disabled])')
      .first();
    await expect(minusBtn).toBeVisible({ timeout: 10000 });
    await minusBtn.click();
    await expect.poll(async () => await this.getBagCount(), { timeout: 15000 }).toBe(beforeCount - 1);
  }

  async deleteFirstItemFromBag() {
    const beforeCount = await this.getBagCount();
    const bagDrawer = this.page.locator('[role="dialog"]').first();
    const removeBtn = bagDrawer
      .locator('button[aria-label*="remove" i], button[aria-label*="delete" i], button:has-text("Remove")')
      .first();
    await expect(removeBtn).toBeVisible({ timeout: 10000 });
    await removeBtn.click();
    await expect.poll(async () => await this.getBagCount(), { timeout: 15000 }).toBeLessThan(beforeCount);
  }

}
