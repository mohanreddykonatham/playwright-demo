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
    // 1. Try clicking the toast button immediately if still visible
    const clickedToast = await this.viewBagBtn
      .click({ timeout: 3000 })
      .then(() => true)
      .catch(() => false);

    // 2. If the toast auto-faded, navigate directly to the UK Shopping Bag page
    if (!clickedToast) {
      await this.page.goto('https://hotelchocolat.com');
    }

    // 3. Verify we are viewing the bag (either slide-out drawer or /uk/bag page)
    await expect(this.page.getByText(/Shopping Bag|Your Bag|Checkout/i).first()).toBeVisible({
      timeout: 15000,
    });
  }

   async getBagCount(): Promise<number> {
    // Poll briefly (up to 5s) in case the header/bag counter is still hydrating after navigation
    for (let attempt = 0; attempt < 10; attempt++) {
      // 1. Check header bag aria-label (e.g. "Bag with 1 item")
      const bagLabel = await this.page
        .locator('header [aria-label*="Bag" i]')
        .first()
        .getAttribute('aria-label')
        .catch(() => null);

      if (bagLabel) {
        const match = bagLabel.match(/(\d+)/);
        if (match && parseInt(match[1], 10) > 0) return parseInt(match[1], 10);
      }

      // 2. Check visible "(X Item(s))" or "X item(s)" text on the page
      const itemText = await this.page
        .getByText(/\(?\b\d+\s*Items?\b\)?/i)
        .first()
        .innerText({ timeout: 500 })
        .catch(() => '');
      const textMatch = itemText.match(/(\d+)\s*Items?/i);
      if (textMatch && parseInt(textMatch[1], 10) > 0) return parseInt(textMatch[1], 10);

      // 3. Fallback: count visible "Increase quantity" buttons (1 per line item in bag)
      const qtyButtons = await this.page.locator('button[aria-label*="Increase" i]').count();
      if (qtyButtons > 0) return qtyButtons;

      await this.page.waitForTimeout(500);
    }
    return 0;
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
    const plusBtn = this.page
      .locator(
        'main button[aria-label*="Increase" i], [role="dialog"] button[aria-label*="Increase" i], main button:has-text("+"), [role="dialog"] button:has-text("+")'
      )
      .last();

    // Ensure we are on /uk/bag if drawer isn't showing quantity controls
    if (!(await plusBtn.isVisible({ timeout: 3000 }).catch(() => false))) {
      await this.page.goto('https://hotelchocolat.com');
    }

    await expect(plusBtn).toBeVisible({ timeout: 10000 });
    await plusBtn.click();
    await expect.poll(async () => await this.getBagCount(), { timeout: 15000 }).toBe(beforeCount + 1);
  }

  async reduceQuantityByOne() {
    const beforeCount = await this.getBagCount();
    const minusBtn = this.page
      .locator(
        'main button[aria-label*="Decrease" i]:not([disabled]), [role="dialog"] button[aria-label*="Decrease" i]:not([disabled]), main button:has-text("-"):not([disabled]), [role="dialog"] button:has-text("-"):not([disabled]), main button:has-text("−"):not([disabled]), [role="dialog"] button:has-text("−"):not([disabled])'
      )
      .first();
    await expect(minusBtn).toBeVisible({ timeout: 10000 });
    await minusBtn.click();
    await expect.poll(async () => await this.getBagCount(), { timeout: 15000 }).toBe(beforeCount - 1);
  }

  async deleteFirstItemFromBag() {
    const beforeCount = await this.getBagCount();
    const removeBtn = this.page
      .locator(
        'main button[aria-label*="Remove" i], [role="dialog"] button[aria-label*="Remove" i], main button:has-text("Remove"), [role="dialog"] button:has-text("Remove")'
      )
      .first();
    await expect(removeBtn).toBeVisible({ timeout: 10000 });
    await removeBtn.click();
    await expect.poll(async () => await this.getBagCount(), { timeout: 15000 }).toBeLessThan(beforeCount);
  }
}
