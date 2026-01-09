// ExtentManager.cs
using AventStack.ExtentReports;
using AventStack.ExtentReports.Reporter;


namespace PlaywrightTests
{
    public static class ExtentManager
    {
        private static ExtentReports? _extent;

        public static ExtentReports GetExtent()
        {
            if (_extent == null)
            {
                var reportPath = System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), "Reports", "ExtentReport.html");
                System.IO.Directory.CreateDirectory(System.IO.Path.GetDirectoryName(reportPath)!);

                var htmlReporter = new ExtentHtmlReporter(reportPath);
                _extent = new ExtentReports();
                _extent.AttachReporter(htmlReporter);
            }
            return _extent;
        }
    }
}