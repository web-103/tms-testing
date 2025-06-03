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
  TestRunnerResult: TestRunnerResultModel(sequelize),
  AuditTrail: AuditTrailModel(sequelize),
  Settings: SettingsModel(sequelize),
  sequelize,
  Sequelize, //  library
};

DB.Modules.belongsTo(DB.Projects, { as: "project", foreignKey: "projectId" });
DB.Projects.hasMany(DB.Modules, { foreignKey: "projectId" });
DB.TestSuites.belongsTo(DB.Modules, { as: "modules", foreignKey: "moduleId" });
DB.Modules.hasMany(DB.TestSuites, {
  as: "testSuites",
  foreignKey: "moduleId",
});

DB.Roles.hasMany(DB.RolePermissions, {
  foreignKey: "roleId",
});

DB.TestCase.belongsTo(DB.Projects, {
  foreignKey: "projectId",
  as: "projects",
});

DB.TestCase.belongsTo(DB.Modules, {
  foreignKey: "moduleId",
  as: "modules",
});

DB.TestCase.belongsTo(DB.Users, {
  foreignKey: "createdBy",
  as: "users",
});

// DB.TestCase.belongsTo(DB.TestSuites, {
//   foreignKey: "testSuiteId",
//   as: "testSuite",
// });

// DB.TestSuites.hasMany(DB.TestCase, {
//   foreignKey: "testSuiteId",
//   as: "testCases",
// });

DB.TestSuites.belongsTo(DB.Users, {
  foreignKey: "createdBy",
  as: "user",
});

DB.Modules.hasMany(DB.TestCase, {
  foreignKey: "moduleId",
  as: "testCases",
});

DB.TestCase.belongsTo(DB.Modules, {
  foreignKey: "moduleId",
  as: "module",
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

DB.TestRunnerTestCase.belongsTo(DB.TestCase, {
  foreignKey: "testCaseId",
});

DB.TestRunner.hasMany(DB.TestRunnerTestCase, {
  foreignKey: "testRunnerId",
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

export default DB;
