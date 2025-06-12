export interface TestResult {
  createdAt: string | Date;
  passTestCase: number;
  failedTestCase: number;
  blockedTestCase?: number;
  skippedTestCase?: number;
  totalTestCase: number;
  notRunTestCase: number;
}
