"use strict";

import { Sequelize, Model } from "sequelize";
import * as dbConfig from "../config/db.config"; // Adjust the path if necessary

import ModuleModel from "./module";
import ProjectModel from "./project";
import PlanModel from "./plan";
import TestSuiteModel from "./testSuite";
import UserModel from "./users";
import PermissionModel from "./permissions";
import RoleModel from "./role";
import RolePermissionModel from "./rolePermissions";
import UserPlanModel from "./userPlan";
import TestCaseModels from "./testCase";
import TagsModels from "./tags";
import TagsPriorityModel from "./tagsPriority";
import CollectionModel from "./collection";
import ApiRequestModel from "./apiRequest";
import testRunner from "./testRunner";
import testRunnerTestCase from "./testRunnerTestCase";
import TestCaseImageModel from "./testCaseImage";
import TestRunnerResultModel from "./testRunnerResult";
import AuditTrailModel from "./auditTrail";
import SettingsModel from "./settings";
import collectionEnvironment from "./collectionEnvironment";
import jiraIntegration from "./jiraIntegration";
import TestRunnerTestCaseHistory from "./testRunnerTestCaseHistory";
import DefectmangementModel from "./defectManagement";
import DefectPriorityModel from "./defectPriority";
import DefectStatusModel from "./defectStatus";
import DefectSeverityModel from "./defectSeverity";
import PlaywrightScriptModel from "./playwrightScript";
import PlaywrightScriptTestModel from "./playwrightScriptTest";
import PlaywrightScriptTestHistoryModel from "./playwrightScriptTestsHistory";
import WikiPageModel from "./wikipage";
import NotificationModel from "./notification";
import SubscriptionModel from "./subscription";
import PaymentLogModel from "./paymentLog";
import ApiRunnerConnectionModel from "./apiRunnerConnection";
import ApiRunnerHistoryModel from "./apiRunnerHistory";

const sequelize = new Sequelize(
  dbConfig.database,
  dbConfig.username,
  dbConfig.password,
  {
    host: dbConfig.host,
    port: +dbConfig.port,
    dialect: dbConfig.dialect as any,
    pool: {
      max: dbConfig.pool.max,
      min: dbConfig.pool.min,
      acquire: dbConfig.pool.acquire,
      idle: dbConfig.pool.idle,
    },
    logging: false,
    define: {
      hooks: {
        beforeUpdate: (record: Model, options: any) => {
          record.setDataValue(
            "updatedAt",
            new Date().toISOString().replace(/T/, " ").replace(/\..+/g, "")
          );
        },
      },
    },
  }
);

sequelize
  .authenticate()
  .then(() => {
    console.log("Database Connected");
  })
  .catch((err) => {
    console.log("Unable to connect to the database:", err);
  });

const DB: any = {
  Modules: ModuleModel(sequelize),
  Projects: ProjectModel(sequelize),
  TestSuites: TestSuiteModel(sequelize),
  Users: UserModel(sequelize),
  Plan: PlanModel(sequelize),
  Permissions: PermissionModel(sequelize),
  Roles: RoleModel(sequelize),
  RolePermissions: RolePermissionModel(sequelize),
  UserPlans: UserPlanModel(sequelize),
  TestCase: TestCaseModels(sequelize),
  TestCaseImage: TestCaseImageModel(sequelize),
  Tags: TagsModels(sequelize),
  TestPriority: TagsPriorityModel(sequelize),
  Collections: CollectionModel(sequelize),
  ApiRequest: ApiRequestModel(sequelize),
  TestRunner: testRunner(sequelize),
  TestRunnerTestCase: testRunnerTestCase(sequelize),
  TestRunnerTestCaseHistory: TestRunnerTestCaseHistory(sequelize),
  TestRunnerResult: TestRunnerResultModel(sequelize),
  AuditTrail: AuditTrailModel(sequelize),
  Settings: SettingsModel(sequelize),
  CollectionEnvironment: collectionEnvironment(sequelize),
  DefectManagement: DefectmangementModel(sequelize),
  Notification: NotificationModel(sequelize),
  WikiPages: WikiPageModel(sequelize),
  DefectPriority: DefectPriorityModel(sequelize),
  DefectSeverity: DefectSeverityModel(sequelize),
  DefectStatus: DefectStatusModel(sequelize),
  JiraIntegration: jiraIntegration(sequelize),
  PlaywrightScript: PlaywrightScriptModel(sequelize),
  PlaywrightScriptTest: PlaywrightScriptTestModel(sequelize),
  PlaywrightScriptTestHistory: PlaywrightScriptTestHistoryModel(sequelize),
  Subscription: SubscriptionModel(sequelize),
  PaymentLog: PaymentLogModel(sequelize),
  ApiRunnerConnection: ApiRunnerConnectionModel(sequelize),
  ApiRunnerHistory: ApiRunnerHistoryModel(sequelize),
  sequelize,
  Sequelize, //  library
};

DB.PlaywrightScript.hasMany(DB.PlaywrightScriptTest, {
  as: "test_data",
  foreignKey: "playwrightScriptId",
});

DB.PlaywrightScript.belongsTo(DB.Users, {
  as: "created_user",
  foreignKey: "createdBy",
});

DB.PlaywrightScript.belongsTo(DB.TestCase, {
  foreignKey: "testCaseId",
  as: "testCase",
});

DB.TestCase.hasOne(DB.PlaywrightScript, {
  foreignKey: "testCaseId",
  as: "playwrightScript",
});

DB.TestCase.hasMany(DB.DefectManagement, {
  foreignKey: "testCaseId",
  as: "defectManagement",
});

DB.DefectManagement.belongsTo(DB.TestCase, {
  foreignKey: "testCaseId",
  as: "testCase",
});

DB.PlaywrightScript.belongsTo(DB.Projects, {
  as: "project_details",
  foreignKey: "projectId",
});

DB.PlaywrightScriptTestHistory.belongsTo(DB.Projects, {
  as: "project_details",
  foreignKey: "projectId",
});

DB.PlaywrightScriptTestHistory.belongsTo(DB.Users, {
  foreignKey: "createdBy",
  as: "created_user",
});

DB.Modules.belongsTo(DB.Projects, { as: "project", foreignKey: "projectId" });
DB.Projects.hasMany(DB.Modules, { foreignKey: "projectId" });

DB.Roles.hasMany(DB.RolePermissions, {
  foreignKey: "roleId",
});

DB.TestRunnerResult.belongsTo(DB.Users, {
  foreignKey: "createdBy",
  as: "user",
});

DB.TestRunnerTestCase.hasMany(DB.TestRunnerTestCaseHistory, {
  foreignKey: "testRunnerTestCaseId",
  as: "TestRunnerTestCaseHistory",
});

DB.TestCase.belongsTo(DB.Projects, {
  foreignKey: "projectId",
  as: "projects",
});

DB.TestCase.belongsTo(DB.Modules, {
  foreignKey: "moduleId",
  as: "modules",
});

DB.Modules.hasMany(DB.TestCase, {
  foreignKey: "moduleId",
  as: "testCases",
});

DB.TestCase.belongsTo(DB.Users, {
  foreignKey: "createdBy",
  as: "users",
});

DB.TestSuites.belongsTo(DB.Users, {
  foreignKey: "createdBy",
  as: "user",
});

DB.Users.hasMany(DB.TestSuites, {
  foreignKey: "createdBy",
  as: "createdTestsuites",
});
DB.TestCase.belongsTo(DB.TestPriority, {
  as: "statusPriority",
  foreignKey: "statusPriorityId",
});
DB.TestCase.belongsTo(DB.Tags, { as: "tag", foreignKey: "tagsId" });

DB.UserPlans.belongsTo(DB.Plan, {
  foreignKey: "planId",
  as: "plan",
});

DB.Plan.hasMany(DB.UserPlans, {
  foreignKey: "planId",
  as: "userPlans",
});

DB.Collections.hasMany(DB.ApiRequest, {
  foreignKey: "collectionId",
});

DB.Collections.belongsTo(DB.Projects, {
  foreignKey: "projectId",
});

DB.ApiRequest.belongsTo(DB.Collections, {
  foreignKey: "collectionId",
});
DB.Modules.belongsTo(DB.Users, {
  foreignKey: "createdBy",
  as: "user", // alias used in your include
});
DB.Projects.belongsTo(DB.Users, {
  foreignKey: "createdBy",
  as: "user", // alias used in your include
});

DB.Projects.belongsTo(DB.Users, {
  foreignKey: "organizationId",
  targetKey: "organizationId",
  as: "clientAdmin",
});

DB.TestRunnerTestCase.belongsTo(DB.TestCase, {
  foreignKey: "testCaseId",
});

DB.TestRunner.hasMany(DB.TestRunnerTestCase, {
  foreignKey: "testRunnerId",
});

DB.Collections.hasMany(DB.ApiRunnerConnection, {
  foreignKey: "collectionId",
  as: "apiConnections",
});

DB.TestRunner.belongsTo(DB.Users, {
  foreignKey: "createdBy",
});

DB.TestRunnerResult.belongsTo(DB.TestRunner, {
  foreignKey: "testRunnerId",
});

DB.Users.hasMany(DB.Projects, {
  foreignKey: "createdBy",
  as: "projects",
});
DB.TestCaseImage.belongsTo(DB.TestCase, {
  foreignKey: "testCaseId",
  as: "testCase",
});

DB.TestCase.hasMany(DB.TestCaseImage, {
  foreignKey: "testCaseId",
  as: "testCaseImages",
});
DB.Users.hasOne(DB.Settings, {
  foreignKey: "userId",
  as: "settings",
});
DB.Settings.belongsTo(DB.Users, {
  foreignKey: "userId",
  as: "user",
});
// JiraIntegration belongs to Projects
DB.Projects.hasOne(DB.JiraIntegration, {
  foreignKey: "projectId",
  as: "jiraIntegration",
});

DB.JiraIntegration.belongsTo(DB.Projects, {
  foreignKey: "projectId",
  as: "project",
});

DB.TestRunner.belongsTo(DB.JiraIntegration, {
  foreignKey: "projectId",
  targetKey: "projectId",
  as: "jiraIntegration",
});

DB.JiraIntegration.hasMany(DB.TestRunner, {
  foreignKey: "projectId",
  sourceKey: "projectId",
  as: "testRunners",
});

DB.AuditTrail.belongsTo(DB.Users, {
  foreignKey: "actionMadeBy",
  as: "actionMaker",
});

DB.AuditTrail.belongsTo(DB.Users, {
  foreignKey: "actionTakenFor",
  as: "actionTarget",
});

DB.Users.hasMany(DB.AuditTrail, {
  foreignKey: "actionMadeBy",
  as: "madeActions",
});

DB.Users.hasMany(DB.AuditTrail, {
  foreignKey: "actionTakenFor",
  as: "receivedActions",
});

DB.TestRunnerResult.belongsTo(DB.Projects, {
  foreignKey: "projectId",
  as: "project",
});

DB.Projects.hasMany(DB.TestRunnerResult, {
  foreignKey: "projectId",
  as: "testRunnerResults",
});

DB.Users.hasMany(DB.UserPlans, {
  foreignKey: "userId",
  as: "userPlans",
});

DB.DefectManagement.belongsTo(DB.Users, {
  foreignKey: "assignee_id",
  as: "assignee",
});

DB.DefectManagement.belongsTo(DB.Projects, {
  foreignKey: "project_id",
  as: "project",
});

DB.DefectManagement.belongsTo(DB.Users, {
  foreignKey: "reported_by",
  as: "reporter",
});

DB.Plan.hasMany(DB.Subscription, { foreignKey: "planId" });
DB.Subscription.belongsTo(DB.Plan, { foreignKey: "planId" });

DB.Subscription.hasMany(DB.PaymentLog, { foreignKey: "subscriptionId" });
DB.PaymentLog.belongsTo(DB.Subscription, { foreignKey: "subscriptionId" });

DB.Users.hasMany(DB.Subscription, {
  foreignKey: "user_id",
  as: "userSubscription",
});

DB.UserPlans.belongsTo(DB.Subscription, {
  foreignKey: "subscriptionId",
  as: "subscription",
});

DB.Subscription.hasMany(DB.UserPlans, {
  foreignKey: "subscriptionId",
  as: "userPlans",
});

DB.ApiRunnerHistory.belongsTo(DB.Projects, {
  foreignKey: "projectId",
  as: "project",
});

DB.ApiRunnerHistory.belongsTo(DB.Users, {
  foreignKey: "createdBy",
  as: "createdUser",
});

DB.Projects.hasMany(DB.ApiRunnerHistory, {
  foreignKey: "projectId",
  as: "apiRunnerHistories",
});

DB.Users.hasMany(DB.ApiRunnerHistory, {
  foreignKey: "createdBy",
  as: "apiRunnerHistories",
});

export default DB;
