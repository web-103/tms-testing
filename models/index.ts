"use strict";

import { Sequelize, Model } from "sequelize";
import * as dbConfig from "../config/db.config"; // Adjust the path if necessary

import ModuleModel from "./module";
import ProjectModel from "./project";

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
  Project: ProjectModel(sequelize),
  sequelize, // connection instance (RAW queries)
  Sequelize, //  library
};

// ModuleModel.belongsTo(ProjectModel, {
//   foreignKey: "projectId",
//   as: "project",
// });

// ProjectModel.hasMany(ModuleModel, {
//   foreignKey: "projectId",
//   as: "modules",
// });
export default DB;
