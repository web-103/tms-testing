import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IJiraIntegration extends BaseModelAttributes {
    userId?: string | null;
    projectId: string | null;
    jiraBaseUrl?: string | null;
    jiraEmail?: string | null;
    status: boolean;
    jiraApiToken: string;
    jiraProjectId: string | null;
}

export type JiraInteGrationAttributes = Optional<IJiraIntegration, "id">;

export class JiraInteGrationModel
  extends Model<IJiraIntegration, JiraInteGrationAttributes>
  implements IJiraIntegration
{
  id: number;
  userId?: string | null;
  jiraBaseUrl?: string | null;
  jiraEmail?: string | null;
  status: boolean;
  jiraApiToken: string;
  projectId: string | null;
  jiraProjectId: string | null;
  createdAt: Date | null;
  updatedAt: Date | null;
  deletedAt?: Date | null;
}
