import { Model } from "sequelize";

export interface CollectionEnvironmentAttributes {
    id: number;
    name: string;
    projectId: number;
    keyValues: Array<{ key: string; value: any }>;
    createdBy: number;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date;
}

export interface CollectionEnvironmentRequest {
    name?: string;
    projectId?: number;
    keyValues?: Array<{ key: string; value: any, isCheck: boolean }>;
}

export class CollectionEnvironmentModel extends Model<CollectionEnvironmentAttributes> implements CollectionEnvironmentAttributes {
    public id!: number;
    public name!: string;
    public createdBy!: number;
    public keyValues!: Array<{ key: string; value: any }>;
    public projectId!: number;
    public deletedAt: Date;
    public createdAt!: Date;
    public updatedAt!: Date;
}
