"use strict";

import { Sequelize, Model } from "sequelize";
import * as dbConfig from "../config/db.config"; // Adjust the path if necessary

import ModuleModel from "./module";
import ProjectModel from "./project";
import PlanModel from "./plan";
import TestSuiteModel from "./testSuite";
import UserModel from "./users";
import PermissionModel from "./permissions";
import RoleModel from './role'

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
  sequelize,
  Sequelize, //  library
};

DB.Modules.belongsTo(DB.Projects, { as: "project", foreignKey: "projectId" });
DB.Projects.hasMany(DB.Modules, { foreignKey: "projectId" });
DB.TestSuites.belongsTo(DB.Modules, { as: "module", foreignKey: "moduleId" });
DB.Modules.hasMany(DB.TestSuites, { foreignKey: "moduleId" });

export default DB;
