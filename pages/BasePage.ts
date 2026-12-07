import { Page } from '@playwright/test';

export class BasePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async pause(seconds: number = 5) {
    await this.page.waitForTimeout(seconds * 1000);
  }
}
