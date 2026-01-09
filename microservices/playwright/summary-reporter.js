class SummaryReporter {
  constructor() {
    this.passed = 0;
    this.failed = 0;
    this.skipped = 0;
    this.total = 0;
  }

  onTestEnd(test, result) {
    this.total++;
    if (result.status === "passed") {
      this.passed++;
    } else if (result.status === "skipped") {
      this.skipped++;
    } else {
      this.failed++;
    }
  }

  onEnd() {
    const summary = {
      passed: this.passed,
      failed: this.failed,
      skipped: this.skipped,
      total: this.total,
    };

    console.log("\n📊 Test Summary:");
    console.log(`  Passed: ${summary.passed}`);
    console.log(`  Failed: ${summary.failed}`);
    console.log(`  Skipped: ${summary.skipped}`);
    console.log(`  Total: ${summary.total}`);

    // ✅ Save to JSON file too
    const fs = require("fs");
    fs.mkdirSync("dist/playwright", { recursive: true });
    fs.writeFileSync(
      "dist/playwright/summary.json",
      JSON.stringify(summary, null, 2)
    );
  }
}

module.exports = SummaryReporter;
