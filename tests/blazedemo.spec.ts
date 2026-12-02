import { test } from '@playwright/test';
import { BlazeDemoPage } from '../pages/BlazeDemoPage';

test('Book a flight from Boston to London', async ({ page }) => {
  const blazeDemo = new BlazeDemoPage(page);

  await blazeDemo.goto();
  await blazeDemo.searchFlights('Boston', 'London');
  await blazeDemo.chooseFirstFlight();

  await blazeDemo.completePurchase({
    name: 'Mohan Reddy',
    address: '123 High Street',
    city: 'Basingstoke',
    state: 'Hampshire',
    zipCode: 'RG21 1AA',
    cardNumber: '4111111111111111',
    nameOnCard: 'Mohan Reddy',
  });

  // Trigger a real Playwright assertion failure when running in 'fail' mode
  const expectedMessage =
    process.env.FORCE_FAIL === 'true'
      ? 'Intentional Failure: Wrong Confirmation Heading'
      : 'Thank you for your purchase today!';

  await blazeDemo.verifyPurchaseConfirmation(expectedMessage);
});

