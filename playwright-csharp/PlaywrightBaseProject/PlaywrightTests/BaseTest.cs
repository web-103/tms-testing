using System;
using System.IO;
using System.Threading.Tasks;
using Microsoft.Playwright;
using NUnit.Framework;
using AventStack.ExtentReports;
using AventStack.ExtentReports.Reporter;


namespace PlaywrightTests.Base
{
    [SetUpFixture]
    public class GlobalSetup
    {
        [OneTimeSetUp]
        public void Setup() { }

        [OneTimeTearDown]
        public void TearDown()
        {
            ExtentManager.GetExtent().Flush();
        }
    }

    public class BaseTest
    {
        protected IPlaywright? Playwright;
        protected IBrowser? Browser;
        protected IBrowserContext? Context;
        protected IPage? Page;

        // ExtentReports objects
        protected ExtentReports? _extent;
        protected ExtentTest? Test;

        private readonly string ReportDir = Path.Combine(Directory.GetCurrentDirectory(), "Reports");

        [SetUp]
        public async Task SetUp()
        {
            // Initialize ExtentReports
            _extent = ExtentManager.GetExtent();
            Test = _extent.CreateTest(TestContext.CurrentContext.Test.Name);

            // Ensure Reports folder exists
            if (!Directory.Exists(ReportDir))
                Directory.CreateDirectory(ReportDir);

            // Launch Playwright
            Playwright = await Microsoft.Playwright.Playwright.CreateAsync();
            Browser = await Playwright.Chromium.LaunchAsync(new BrowserTypeLaunchOptions { Headless = true });

            Context = await Browser.NewContextAsync(new BrowserNewContextOptions
            {
                RecordVideoDir = ReportDir,
                RecordVideoSize = new RecordVideoSize { Width = 1280, Height = 720 }
            });

            Page = await Context.NewPageAsync();
        }

        [TearDown]
        public async Task TearDown()
        {
            var testStatus = TestContext.CurrentContext.Result.Outcome.Status;
            var testName = TestContext.CurrentContext.Test.Name;

            var screenshotPath = Path.Combine(ReportDir, $"{testName}.png");
            string? videoPath = null;

            // Screenshot
            try
            {
                if (Page != null)
                    await Page.ScreenshotAsync(new PageScreenshotOptions { Path = screenshotPath });

                if (testStatus == NUnit.Framework.Interfaces.TestStatus.Passed)
                    Test?.Pass("Test Passed").AddScreenCaptureFromPath(screenshotPath);
                else
                    Test?.Fail($"Test Failed: {TestContext.CurrentContext.Result.Message}")
                         .AddScreenCaptureFromPath(screenshotPath);
            }
            catch (Exception ex)
            {
                Test?.Error($"Screenshot error: {ex.Message}");
            }

            // Video path before cleanup
            try
            {
                if (Page?.Video != null)
                {
                    videoPath = await Page.Video.PathAsync();
                }
            }
            catch (Exception ex)
            {
                Test?.Error($"Video path error: {ex.Message}");
            }

            // Cleanup
            if (Page != null) await Page.CloseAsync();
            if (Context != null) await Context.CloseAsync();
            if (Browser != null) await Browser.CloseAsync();
            Playwright?.Dispose();

            // Move video after cleanup
            try
            {
                if (!string.IsNullOrEmpty(videoPath) && File.Exists(videoPath))
                {
                    var finalVideoPath = Path.Combine(ReportDir, $"{testName}.webm");
                    if (File.Exists(finalVideoPath)) File.Delete(finalVideoPath);
                    File.Move(videoPath, finalVideoPath);

                    var videoHtml = $"<video width='640' height='360' controls>" +
                                    $"<source src='{Path.GetFileName(finalVideoPath)}' type='video/webm'></video>";
                    Test?.Info("Test Video:").Info(videoHtml);
                }
            }
            catch (Exception ex)
            {
                Test?.Error($"Video handling error: {ex.Message}");
            }

            _extent?.Flush();
        }
    }
}
