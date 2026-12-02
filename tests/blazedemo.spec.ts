import { test, expect } from '@playwright/test';

test('books a flight from Boston to London', async ({ page }) => {
  await page.goto('https://blazedemo.com/');

  await page.locator('select[name="fromPort"]').selectOption('Boston');
  await page.locator('select[name="toPort"]').selectOption('London');
  await page.getByRole('button', { name: 'Find Flights' }).click();

  await page.getByRole('button', { name: 'Choose This Flight' }).first().click();

  await page.locator('input[name="inputName"]').fill('Test Passenger');
  await page.locator('input[name="address"]').fill('123 Test Street');
  await page.locator('input[name="city"]').fill('Test City');
  await page.locator('input[name="state"]').fill('Test State');
  await page.locator('input[name="zipCode"]').fill('12345');
  await page.locator('select[name="cardType"]').selectOption('Visa');
  await page.locator('input[name="creditCardNumber"]').fill('4111111111111111');
  await page.locator('input[name="creditCardMonth"]').fill('12');
  await page.locator('input[name="creditCardYear"]').fill('2030');
  await page.locator('input[name="nameOnCard"]').fill('Test Passenger');

  await page.getByRole('button', { name: 'Purchase Flight' }).click();

  await expect(
    page.getByRole('heading', { name: 'Thank you for your purchase today!' }),
  ).toBeVisible();
});
