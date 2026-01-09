"use strict";

import { Sequelize, Model } from "sequelize";
import * as dbConfig from "../config/db.config"; 

import PlanModel from "./plan";
import UserModel from "./users";
import UserPlanModel from "./userPlan";
import TestCaseModels from "./testCase";
import PlaywrightScriptModel from "./playwrightScript";
import PlaywrightScriptTestModel from "./playwrightScriptTest";
import PlaywrightScriptTestHistoryModel from "./playwrightScriptTestsHistory";
import ProjectModel from "./project";
import jiraIntegration from "./jiraIntegration";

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
  PlaywrightScript: PlaywrightScriptModel(sequelize),
  Users: UserModel(sequelize),
  Plan: PlanModel(sequelize),
  JiraIntegration: jiraIntegration(sequelize),
  UserPlans: UserPlanModel(sequelize),
  TestCase: TestCaseModels(sequelize),
  Projects: ProjectModel(sequelize),
  PlaywrightScriptTestHistory: PlaywrightScriptTestHistoryModel(sequelize),
  PlaywrightScriptTest: PlaywrightScriptTestModel(sequelize),
  sequelize,
  Sequelize, //  library
};

DB.PlaywrightScript.belongsTo(DB.Users, {
  as: "created_user",
  foreignKey: "createdBy",
});

DB.UserPlans.belongsTo(DB.Plan, {
  foreignKey: "planId",
  as: "plan",
});

DB.Plan.hasMany(DB.UserPlans, {
  foreignKey: "planId",
  as: "userPlans",
});

DB.Users.hasMany(DB.UserPlans, {
  foreignKey: "userId",
  as: "userPlans",
});

export default DB;
