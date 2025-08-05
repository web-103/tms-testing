import { Model } from "sequelize";

export interface DefectmangementAttributes {
  id?: number;
  title: string;
  status: "New" | "In-progress" | "Retest" | "Closed";
  description: string;
  severity?: "Minor" | "Major" | "Critical";
  priority?: "Low" | "Medium" | "High";
  projectId: number;
  assigneeId: number;
  reportedBy: number;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
  indexing?: number | null;
}

export class DefectmangementModel
  extends Model<DefectmangementAttributes>
  implements DefectmangementAttributes {
  public id!: number;
  public title: string;
  public status: "New" | "In-progress" | "Retest" | "Closed";
  public description: string;
  public severity?: "Minor" | "Major" | "Critical";
  public priority?: "Low" | "Medium" | "High";
  public projectId: number;
  public assigneeId: number;
  public reportedBy: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
  public deletedAt!: Date | null;
  public indexing!: number | null;
}

export interface CreateApiRequestResponse {
  status: number;
  success: boolean;
  message: string;
  data: Record<string, unknown>;
  options: Record<string, unknown>;
}

export interface Defect {
  id: number;
  title: string;
  description: string;
  severity: "Low" | "Medium" | "High" | "Critical";
  status: "Open" | "In Progress" | "Resolved" | "Closed";
  createdAt: string;
  updatedAt: string;
}

export interface CreateDefectResponse {
  status: number;
  success: boolean;
  message: string;
  data: { id: number };
  options: Record<string, unknown>;
}

export interface GetDefectByIdResponse {
  status: number;
  success: boolean;
  message: string;
  data: Defect;
  options: Record<string, unknown>;
}

export interface UpdateDefectResponse {
  status: number;
  success: boolean;
  message: string;
  data: Partial<Defect>;
  options: Record<string, unknown>;
}

export interface DeleteDefectResponse {
  status: number;
  success: boolean;
  message: string;
  data: { id: number };
  options: Record<string, unknown>;
}

export interface ListDefectsResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    defects: Defect[];
  };
  options: Record<string, unknown>;
}
