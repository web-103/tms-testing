import { Model } from 'sequelize';

export interface DefectmangementAttributes {
    id?: number;
    title: string;
    status: 'New' | 'In-progress' | 'Retest' | 'Closed';
    description: string;
    severity?: 'Minor' | 'Major' | 'Critical';
    priority?: 'Low' | 'Medium' | 'High';
    projectId: number;
    assigneeId: number;
    reportedBy: number;
    createdAt?: Date;
    updatedAt?: Date;
    deletedAt?: Date | null;
}

export class DefectmangementModel extends Model<DefectmangementAttributes> implements DefectmangementAttributes {
    public id!: number;
    public title: string;
    public status: 'New' | 'In-progress' | 'Retest' | 'Closed';
    public description: string;
    public severity?: 'Minor' | 'Major' | 'Critical';
    public priority?: 'Low' | 'Medium' | 'High';
    public projectId: number;
    public assigneeId: number;
    public reportedBy: number;
    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;
    public deletedAt!: Date | null;
}


export interface CreateApiRequestResponse {
    status: number;
    success: boolean;
    message: string;
    data: Record<string, unknown>;
    options: Record<string, unknown>;
}
