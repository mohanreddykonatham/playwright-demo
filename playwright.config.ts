import { defineConfig, devices } from '@playwright/test';

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  /* Run tests sequentially, never in parallel */
  fullyParallel: false,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Do not retry on CI so we don't hammer the shopping site */
  retries: 0,
  /* Force 1 single worker both locally and on CI */
  workers: 1,
  /* Increase timeout to 60s to handle your 5-second pauses */
  timeout: 150000,
  /* Keep your custom REPORT_FOLDER output */
  reporter: [['html', { outputFolder: process.env.REPORT_FOLDER || 'playwright-report' }]],
  /* Shared settings for all the projects below. */
   use: {
    viewport: { width: 1920, height: 1080 },
    screenshot: 'on',
    trace: (process.env.TRACE_MODE as 'on' | 'off' | 'retain-on-failure') || 'on-first-retry',
    video:
      process.env.VIDEO_MODE === 'off'
        ? 'off'
        : {
            mode: (process.env.VIDEO_MODE as 'on' | 'retain-on-failure') || 'retain-on-failure',
            size: { width: 1920, height: 1080 },
          },
    launchOptions: {
      slowMo: Number(process.env.SLOW_MO || 0),
    },
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },

    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
     {
      name: 'Microsoft Edge',
    use: { ...devices['Desktop Edge'], channel: 'msedge' },
    },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  /* Run your local dev server before starting the tests */
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});
