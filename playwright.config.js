// Functional tests for the site. Run them with: npx playwright test
// Playwright starts ./serve.sh by itself (or reuses it if it is already running).
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:8099',
  },
  webServer: {
    command: './serve.sh',
    url: 'http://127.0.0.1:8099',
    reuseExistingServer: true,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
});
