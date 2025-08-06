// src/interfaces/collection.ts
import { Model } from 'sequelize';

export interface NotificationAttributes {
    id?: number;
    fromUserId: number;      // ID of the user who triggered the notification
    toUserId: number;        // ID of the user who receives the notification
    defectId?: number | null; // Associated defect/ticket (nullable)
    notificationType: string; // e.g., 'assigned', 'comment', 'status_update'
    isRead?: boolean;         // default: false
    created_at?: Date;
    updated_at?: Date;
    deleted_at?: Date | null;
    createdBy: number;      // ID of the user who created the notification
}


export class NotificationModel extends Model<NotificationAttributes> implements NotificationAttributes {
    public id?: number;
    public fromUserId: number;      // ID of the user who triggered the notification
    public toUserId: number;        // ID of the user who receives the notification
    public defectId?: number | null; // Associated defect/ticket (nullable)
    public notificationType: string; // e.g., 'assigned', 'comment', 'status_update'
    public isRead?: boolean;         // default: false
    public created_at?: Date;
    public updated_at?: Date;
    public deleted_at?: Date | null;
    public createdBy: number;      // ID of the user who created the notification
}

export interface NotificationRequest {
    fromUserId: number;
    toUserId: number;
    notificationType: string;
    defectId: number;
    createdBy: number;
}


// export interface CreateCollectionResponse {
//     status: number;
//     success: boolean;
//     message: string;
//     data: CollectionModel;
//     options: Record<string, any>;
// }



// export interface ApiResponse<T> {
//     status: number;
//     success: boolean;
//     message: string;
//     data: T;
//     options: Record<string, unknown>;
// }

// export interface ApiRequestModel {
//     id: string;
//     name: string;
//     method: string;
//     url: string;
//     headers: string;
//     body: Record<string, unknown>;
//     script: string;
//     collectionId: string;
//     responseBody: Record<string, unknown>;
//     responseStatus: number | null;
//     responseTime: number | null;
//     responseSize: number | null;
//     createdBy: string;
//     createdAt: string;
//     updatedAt: string | null;
//     deletedAt: string | null;
//     isSave: boolean;
// }


// export interface CollectionResponseModel {
//     id: number;
//     name: string;
//     projectId: string;
//     createdBy: number;
//     createdAt: string;
//     updatedAt: string | null;
//     deletedAt: string | null;
//     ApiRequestModels: ApiRequestModel[];
// }

// export type GetCollectionsByProjectIdResponse = ApiResponse<CollectionResponseModel[]>;


// export interface UpdatedCollection {
//     id: number;
//     name: string;
//     projectId: string;
//     createdBy: number;
//     createdAt: string;
//     updatedAt: string | null;
//     deletedAt: string | null;
// }

// export interface UpdateCollectionResponse {
//     status: number;
//     success: boolean;
//     message: string;
//     data: UpdatedCollection;
//     options: Record<string, unknown>;
// }

// export interface DeleteCollectionResponse {
//     status: number;
//     success: boolean;
//     message: string;
//     data: UpdatedCollection;
//     options: Record<string, unknown>;
// }
