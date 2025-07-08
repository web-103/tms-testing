export interface GetAllAuditTrailsRequestQuery {
    actionType?: string | string[];
    search?: string;
    page?:number;
    size?:number;
    sortorder?:string
}

export interface AuditTrailItem {
    id: string;
    actionType: string;
    actionMadeBy: string;
    actionTakenFor: string;
    actionMadeByName: string;
    actionTakenForName: string;
    oldEmail: string | null;
    newEmail: string | null;
    actionReason: string;
    createdAt: string;
}

export interface GetAllAuditTrailsResponse {
    status: number;
    success: boolean;
    message: string;
    data: AuditTrailItem[];
    options: Record<string, any>;
}