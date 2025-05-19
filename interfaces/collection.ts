// src/interfaces/collection.ts
import { Model } from 'sequelize';

export interface CollectionAttributes {
    id: number;
    name: string;
    projectId: number;
    createdBy: number;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date;
}

export class CollectionModel extends Model<CollectionAttributes> implements CollectionAttributes {
    public id!: number;
    public name!: string;
    public createdBy!: number;
    public projectId!: number;
    public deletedAt: Date;
    public createdAt!: Date;
    public updatedAt!: Date;
}

export interface CollectionRequest {
    name: string;
    projectId: number;
}

