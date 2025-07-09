interface ClientAdminDashboardData {
    totalProjectsCount: number;
    totalQAUsersCount: number;
}

interface SuperAdminDashboardData {
    totalClientAdminsCount: number;
    totalQAUsersCount: number;
    totalProjectsCount: number;
    totalActivePlanCount: number;
}

export interface GetDashboardCountsResponse {
    status: number;
    success: boolean;
    message: string;
    data: SuperAdminDashboardData | ClientAdminDashboardData;
    options: Record<string, unknown>;
}

export interface RecentTestRun {
    id: string;
    createdAt: string;
    totalTestCase: number;
    passTestCase: number;
    failedTestCase: number;
    blockedTestCase: number;
    skippedTestCase: number;
    notRunTestcase: number;
}

export interface DashboardProjectCountsData {
    totalModuleCount: number;
    totalAssignedQacount: number;
    testCaseManualCount: number;
    testCaseAiCount: number;
    totalApiCount: number;
    testcaseimportedcount: number;
    passTestCase: number;
    blockedTestCase: number;
    failTestCase: number;
    skipTestCase: number;
    notRunTestcase: number;
    recentTestRuns: RecentTestRun[];
}

export interface GetDashboardProjectCountsResponse {
    status: number;
    success: boolean;
    message: string;
    data: DashboardProjectCountsData;
    options: Record<string, unknown>;
}
