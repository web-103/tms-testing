import { Model, Optional, DataTypes, Sequelize } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IPlaywrightScriptTestHistory extends BaseModelAttributes {
  playwrightScriptTestIds: number[]; // Array of test IDs
  projectId: number;
  createdBy: number;
  totalTestCase?: number;
  passTestCase?: number;
  failedTestCase?: number;
  skippedTestCase?: number;
  filePath?: string;
}

export type PlaywrightScriptTestHistoryAttributes = Optional<
  IPlaywrightScriptTestHistory,
  "id"
>;

export class PlaywrightScriptTestHistoryModel
  extends Model<
    IPlaywrightScriptTestHistory,
    PlaywrightScriptTestHistoryAttributes
  >
  implements IPlaywrightScriptTestHistory {
  id!: number;
  playwrightScriptTestIds!: number[];
  projectId!: number;
  createdBy!: number;
  totalTestCase!: number;
  passTestCase!: number;
  failedTestCase!: number;
  skippedTestCase!: number;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date;
  filePath?: string;
}
