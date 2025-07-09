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


export interface CollectionEnvironmentKeyValue {
    key: string;
    value: string;
    isCheck: boolean;
}

export interface CollectionEnvironmentResponseData {
    id: number;
    name: string;
    keyValues: CollectionEnvironmentKeyValue[];
    projectId: number;
    createdBy: number;
    createdAt: string;
    updatedAt: string | null;
    deletedAt: string | null;
}

export interface CreateCollectionEnvironmentResponse {
    status: number; // 201
    success: boolean;
    message: string;
    data: CollectionEnvironmentResponseData;
    options: Record<string, unknown>;
}

export interface DeleteCollectionEnvironmentData {
    id: number;
}

export interface DeleteCollectionEnvironmentResponse {
    status: number;
    success: boolean;
    message: string;
    data: DeleteCollectionEnvironmentData;
    options: Record<string, unknown>;
}


export interface CollectionEnvironmentKeyValue {
    key: string;
    value: string;
    isCheck: boolean;
}

export interface CollectionEnvironmentSummary {
    id: number;
    name: string;
    keyValues: CollectionEnvironmentKeyValue[];
    projectId?:number;
    createdBy?:number;
    createdAt?:string;
    updatedAt?:string;
}

export interface GetAllCollectionEnvironmentsResponse {
    status: number;
    success: boolean;
    message: string;
    data: CollectionEnvironmentSummary[];
    options: Record<string, unknown>;
}
export interface GetSingleCollectionEnvironmentResponse {
    status: number;
    success: boolean;
    message: string;
    data: CollectionEnvironmentSummary;
    options: Record<string, unknown>;
}
