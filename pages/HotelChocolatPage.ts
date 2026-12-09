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

    async openBagDrawer() {
    // Try clicking the toast button first
    const clickedToast = await this.viewBagBtn
      .click({ timeout: 3000 })
      .then(() => true)
      .catch(() => false);

    if (!clickedToast) {
      await this.page.goto('https://hotelchocolat.com');
    }

    // If the slide-out drawer didn't open the bag items (e.g. toast faded mid-click), go straight to /uk/bag
    const hasQtyButton = await this.page
      .locator('button[aria-label*="Increase quantity" i]')
      .first()
      .isVisible({ timeout: 5000 })
      .catch(() => false);

    if (!hasQtyButton) {
      await this.page.goto('https://hotelchocolat.com');
    }

    await expect(this.page.locator('button[aria-label*="Increase quantity" i]').first()).toBeVisible({
      timeout: 15000,
    });
  }

  async getBagCount(): Promise<number> {
    // Read the total item count directly from the header bag icon or "(X Item(s))" text
    const bagLabel = await this.page
      .locator('header [aria-label*="Bag" i]')
      .first()
      .getAttribute('aria-label')
      .catch(() => null);

    if (bagLabel) {
      const match = bagLabel.match(/(\d+)/);
      if (match) return parseInt(match[1], 10);
    }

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
    const plusBtn = this.page.locator('button[aria-label*="Increase quantity" i]').last();
    await expect(plusBtn).toBeVisible({ timeout: 10000 });
    await plusBtn.click();
    await expect.poll(async () => await this.getBagCount(), { timeout: 15000 }).toBe(beforeCount + 1);
  }

  async reduceQuantityByOne() {
    const beforeCount = await this.getBagCount();
    const minusBtn = this.page.locator('button[aria-label*="Decrease quantity" i]:not([disabled])').first();
    await expect(minusBtn).toBeVisible({ timeout: 10000 });
    await minusBtn.click();
    await expect.poll(async () => await this.getBagCount(), { timeout: 15000 }).toBe(beforeCount - 1);
  }

  async deleteFirstItemFromBag() {
    const beforeCount = await this.getBagCount();
    const removeBtn = this.page
      .locator('button[aria-label*="Remove" i], button[aria-label*="Delete" i], button:has-text("Remove")')
      .first();
    await expect(removeBtn).toBeVisible({ timeout: 10000 });
    await removeBtn.click();
    await expect.poll(async () => await this.getBagCount(), { timeout: 15000 }).toBeLessThan(beforeCount);
  }


}
