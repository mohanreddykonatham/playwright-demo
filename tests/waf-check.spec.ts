import { test, expect } from '@playwright/test';

const candidateStores = [
  { name: 'Pimoroni UK', url: 'https://pimoroni.com' },
  { name: 'Whittard UK', url: 'https://whittard.co.uk' },
  { name: 'Hotel Chocolat UK', url: 'https://hotelchocolat.com' },
];

test.describe('GitHub Runner WAF IP Check', () => {
  for (const store of candidateStores) {
    test(`Check WAF access for ${store.name}`, async ({ page }) => {
      const response = await page.goto(store.url, { waitUntil: 'domcontentloaded' });
      const status = response?.status();
      const title = await page.title();

      console.log(`[${store.name}] HTTP Status: ${status} | Page Title: "${title}"`);

      // Fails if blocked (403/503) or stuck on a Cloudflare "Just a moment..." challenge
      expect(status).toBe(200);
      expect(title).not.toMatch(/Just a moment|Access Denied|Attention Required/i);

      // Polite 5-second pause before checking the next site
      await page.waitForTimeout(5000);
    });
  }
});