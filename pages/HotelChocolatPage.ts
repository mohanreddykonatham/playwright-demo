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
    // 1. Try clicking the "View your Bag with X item" toast button immediately before it auto-fades
    const clickedToast = await this.viewBagBtn
      .click({ timeout: 3000 })
      .then(() => true)
      .catch(() => false);

    // 2. If the toast already faded, click the visible header bag icon (or navigate directly to /uk/bag)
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

    await expect(this.page.getByText(/Shopping Bag \(\d+ Item/i)).toBeVisible({ timeout: 15000 });
  }

  async getBagCount(): Promise<number> {
    const headerText = await this.page.getByText(/Shopping Bag \(\d+ Item/i).innerText();
    const match = headerText.match(/\((\d+)\s+Item/i);
    return match ? parseInt(match[1], 10) : 0;
  }

  async increaseQuantityByOne() {
    const beforeCount = await this.getBagCount();
    // Click the "+" increase quantity button inside the slide-out bag drawer
    const plusBtn = this.page
      .locator('[aria-label*="increase" i], [aria-label*="add" i], button:has-text("+")')
      .last();
    await expect(plusBtn).toBeVisible({ timeout: 10000 });
    await plusBtn.click();

    // Verify bag count strictly increased by 1
    await expect(this.page.getByText(new RegExp(`Shopping Bag \\(${beforeCount + 1} Item`, 'i'))).toBeVisible({
      timeout: 15000,
    });
  }

       async reduceQuantityByOne() {
    const beforeCount = await this.getBagCount();
    // Scope strictly to the slide-out bag drawer ([role="dialog"]) so footer buttons are never matched
    const bagDrawer = this.page.locator('[role="dialog"]').first();
    const minusBtn = bagDrawer
      .locator('button[aria-label*="decrease" i]:not([disabled]), button:has-text("-"):not([disabled]), button:has-text("−"):not([disabled])')
      .first();
    await expect(minusBtn).toBeVisible({ timeout: 10000 });
    await minusBtn.click();

    // Verify bag count strictly decreased by 1
    await expect(this.page.getByText(new RegExp(`Shopping Bag \\(${beforeCount - 1} Item`, 'i'))).toBeVisible({
      timeout: 15000,
    });
  }


  async deleteFirstItemFromBag() {
    const beforeCount = await this.getBagCount();
    // Click Remove / Delete / Trash icon button inside the bag drawer
    const removeBtn = this.page
      .locator('button[aria-label*="remove" i], button[aria-label*="delete" i], button:has-text("Remove")')
      .first();
    await expect(removeBtn).toBeVisible({ timeout: 10000 });
    await removeBtn.click();

    // Verify either the bag count dropped or the empty-bag state is shown
    if (beforeCount <= 1) {
      await expect(this.page.getByText(/Shopping Bag \(0 Item|your bag is empty/i)).toBeVisible({ timeout: 15000 });
    } else {
      await expect(this.page.getByText(new RegExp(`Shopping Bag \\(${beforeCount - 1} Item`, 'i'))).toBeVisible({
        timeout: 15000,
      });
    }
  }
}
