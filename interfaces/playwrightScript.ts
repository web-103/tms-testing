import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IPlaywrightScript extends BaseModelAttributes {
  createdBy?: number;
  fileName?: string;
  filePath?: string;
  isDeleted?: boolean;
  language?: string;
  projectId?: number;
  script?: string;
  title?: string;
  urlLink?: string;
  testCaseId?: number;
  jiraTickets: string[];
  scenario?: string[];
}

export type PlaywrightScriptAttributes = Optional<IPlaywrightScript, "id">;

export class PlaywrightScriptModel
  extends Model<IPlaywrightScript, PlaywrightScriptAttributes>
  implements IPlaywrightScript {
  createdAt: Date | null;
  createdBy?: number | null;
  deletedAt?: Date | null;
  fileName?: string | null;
  filePath?: string | null;
  id: number | null;
  isDeleted?: boolean | null;
  language?: string | null;
  projectId?: number | null;
  script?: string | null;
  title?: string | null;
  updatedAt: Date | null;
  urlLink?: string | null;
  testCaseId?: number | null;
  jiraTickets: string[];
  scenario: string[];
}
