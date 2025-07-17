import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 30 * 1000,
  // fullyParallel: true,
  use: {
    headless: false,
    screenshot: "on",
    video: "retain-on-failure",
  },
  reporter: [
    [
      "html",
      {
        open: "never",
        outputFolder: "dist/playwright/playwright-report", // 👈 Custom report folder
      },
    ],
  ],
  projects: [
    {
      name: "Chromium",
      use: { browserName: "chromium" },
    },
    // {
    //   name: "Firefox",
    //   use: { browserName: "firefox" },
    // },
    // {
    //   name: "WebKit",
    //   use: { browserName: "webkit" },
    // },
  ],
});
