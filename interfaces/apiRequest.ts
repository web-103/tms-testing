import { Model } from 'sequelize';

export interface ApiRequestAttributes {
    id?: number;
    name: string;
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    url: string;
    headers?: object | null;
    body?: object | string | null;
    script?: object | string | null;
    collectionId: number;
    createdBy: number;
    responseBody?: object | null;
    responseStatus?: number | null;
    responseTime?: number | null;
    responseSize?: number | null;
    createdAt?: Date;
    updatedAt?: Date;
    deletedAt?: Date | null;
    isSave?: boolean;
}

export class ApiRequestModel extends Model<ApiRequestAttributes> implements ApiRequestAttributes {
    public id!: number;
    public name!: string;
    public method!: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    public url!: string;
    public headers!: object | null;
    public responseBody!: object | null;
    public responseStatus!: number | null;
    public responseTime!: number | null;
    public responseSize!: number | null;
    public body: object | null;
    public script: object | null;
    public collectionId!: number;
    public createdBy!: number;
    public isSave: boolean;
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
