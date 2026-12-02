import { Page, Locator, expect } from '@playwright/test';

export class BlazeDemoPage {
  readonly page: Page;
  readonly fromPortSelect: Locator;
  readonly toPortSelect: Locator;
  readonly submitButton: Locator;
  readonly flightsHeading: Locator;
  readonly confirmationHeading: Locator;

  constructor(page: Page) {
    this.page = page;
    this.fromPortSelect = page.locator('select[name="fromPort"]');
    this.toPortSelect = page.locator('select[name="toPort"]');
    this.submitButton = page.locator('input[type="submit"]');
    this.flightsHeading = page.locator('h3');
    this.confirmationHeading = page.locator('h1');
  }

  async goto() {
    await this.page.goto('https://blazedemo.com');
    await expect(this.page).toHaveTitle(/BlazeDemo/);
  }

  async searchFlights(from: string, to: string) {
    await this.fromPortSelect.selectOption(from);
    await this.toPortSelect.selectOption(to);
    await this.submitButton.click();
    await expect(this.flightsHeading).toContainText(`Flights from ${from} to ${to}`);
  }

  async chooseFirstFlight() {
    await this.submitButton.first().click();
  }

  async completePurchase(passenger: {
    name: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
    cardNumber: string;
    nameOnCard: string;
  }) {
    await this.page.fill('#inputName', passenger.name);
    await this.page.fill('#address', passenger.address);
    await this.page.fill('#city', passenger.city);
    await this.page.fill('#state', passenger.state);
    await this.page.fill('#zipCode', passenger.zipCode);
    await this.page.fill('#creditCardNumber', passenger.cardNumber);
    await this.page.fill('#nameOnCard', passenger.nameOnCard);
    await this.submitButton.click();
  }

  async verifyPurchaseConfirmation(expectedText: string) {
    await expect(this.confirmationHeading).toHaveText(expectedText);
  }
}
