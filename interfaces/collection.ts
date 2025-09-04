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
    githubRepo?: string;
    githubSourceBranch?: string;
    githubBranch?: string;
    githubTokenResponse?: any;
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


export interface CreateCollectionResponse {
    status: number;
    success: boolean;
    message: string;
    data: CollectionModel;
    options: Record<string, any>;
}



export interface ApiResponse<T> {
    status: number;
    success: boolean;
    message: string;
    data: T;
    options: Record<string, unknown>;
}

export interface ApiRequestModel {
    id: string;
    name: string;
    method: string;
    url: string;
    headers: string;
    body: Record<string, unknown>;
    script: string;
    collectionId: string;
    responseBody: Record<string, unknown>;
    responseStatus: number | null;
    responseTime: number | null;
    responseSize: number | null;
    createdBy: string;
    createdAt: string;
    updatedAt: string | null;
    deletedAt: string | null;
    isSave: boolean;
}


export interface CollectionResponseModel {
    id: number;
    name: string;
    projectId: string;
    createdBy: number;
    createdAt: string;
    updatedAt: string | null;
    deletedAt: string | null;
    ApiRequestModels: ApiRequestModel[];
}

export type GetCollectionsByProjectIdResponse = ApiResponse<CollectionResponseModel[]>;


export interface UpdatedCollection {
    id: number;
    name: string;
    projectId: string;
    createdBy: number;
    createdAt: string;
    updatedAt: string | null;
    deletedAt: string | null;
}

export interface UpdateCollectionResponse {
    status: number;
    success: boolean;
    message: string;
    data: UpdatedCollection;
    options: Record<string, unknown>;
}

export interface DeleteCollectionResponse {
    status: number;
    success: boolean;
    message: string;
    data: UpdatedCollection;
    options: Record<string, unknown>;
}
