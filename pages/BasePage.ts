import { Page } from '@playwright/test';

export class BasePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async pause(seconds: number = 5) {
    await this.page.waitForTimeout(seconds * 1000);
  }

  async showBanner(message: string) {
    await this.page.evaluate((msg) => {
      let banner = document.getElementById('pw-demo-banner');
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'pw-demo-banner';
        Object.assign(banner.style, {
          position: 'fixed',
          top: '12px',
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: 'rgba(20, 20, 25, 0.92)',
          color: '#ffffff',
          padding: '10px 22px',
          borderRadius: '999px',
          fontSize: '15px',
          fontWeight: '600',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          zIndex: '2147483647',
          boxShadow: '0 4px 16px rgba(0,0,0,0.35)',
          border: '1px solid rgba(255,255,255,0.2)',
          pointerEvents: 'none',
        });
        document.body.appendChild(banner);
      }
      banner.textContent = `▶ ${msg}`;
    }, message);
  }
}
