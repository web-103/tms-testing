import { Model } from 'sequelize';

export interface ApiRequestAttributes {
    id?: number;
    name: string;
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    url: string;
    headers?: object | null;
    body?: object | null;
    collectionId: number;
    createdBy: number;
    responseBody?: object | null;
    responseStatus?: number | null;
    createdAt?: Date;
    updatedAt?: Date;
    deletedAt?: Date | null;
}

export class ApiRequestModel extends Model<ApiRequestAttributes> implements ApiRequestAttributes {
    public id!: number;
    public name!: string;
    public method!: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    public url!: string;
    public headers!: object | null;
    public responseBody!: object | null;
    public responseStatus!: number | null;
    public body: object | null;
    public collectionId!: number;
    public createdBy!: number;

    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;
    public deletedAt!: Date | null;
}
