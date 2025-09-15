import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IUser extends BaseModelAttributes {
  firstName?: string | null;
  lastName?: string | null;
  email: string;
  password: string | null;
  phoneNumber: string;
  clientId: string;
  isVerified: boolean;
  isActive: boolean;
  roleId: number;
  verificationToken?: string | null;
  verificationTokenExpiry?: Date | null;
  forgotToken?: string | null;
  forgotTokenExpiry?: Date | null;
  uniqueIdentifier?: string | null;
  userType?: string | null;
  companyName?: string;
  industry?: string | null;
  socketId?: string | null;
  organizationId?: string | null;
  signInType?: string | null;
  planType?: PlanTypes | null;
  stripeCustomerId?: string | null;
  githubToken?: string | null;
  azureToken?: string | null;
  githubWorkFlowId?: string | null;
}

export type UserAttributes = Optional<IUser, "id">;

export class UserModel extends Model<IUser, UserAttributes> implements IUser {
  id: number;
  firstName?: string | null;
  lastName?: string | null;
  email: string;
  password: string | null;
  phoneNumber: string;
  clientId: string;
  isVerified: boolean;
  isActive: boolean;
  roleId: number;
  verificationToken?: string | null;
  verificationTokenExpiry?: Date | null;
  forgotToken?: string | null;
  forgotTokenExpiry?: Date | null;
  userType?: UserTypes | null;
  createdAt: Date | null;
  updatedAt: Date | null;
  deletedAt?: Date | null;
  uniqueIdentifier?: string | null;
  companyName?: string;
  industry?: string | null;
  planType?: PlanTypes | null;
  socketId?: string | null;
  organizationId?: string | null;
  stripeCustomerId?: string | null;
  githubToken?: string | null;
}

export type UserTypes = "super_admin" | "client_admin" | "qa_user" | "admin";
export type PlanTypes = "free" | "paid";


export interface AuthUser {
  id: string;
  email: string;
  roleId: string;
  isAdmin: boolean;
  userType: string | null;
  organizationId: string;
}

export interface UpdateUser {
  userType: UserTypes;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  companyName: string;
  industry: string;
  planId: string;
  email: string;
  roleId: string;
  isActive: boolean;
  oldEmail: string
}


export interface TagItem {
  id: string;
  slug: string | null;
  value: string;
}

export interface TagPagination {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  perPage: number;
}

export interface GetAllTagsResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    rows: TagItem[];
    pagination: TagPagination;
  };
  options: Record<string, any>;
}

export interface UserSettings {
  canEditClientInfo: boolean;
}

export interface UserItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isVerified: boolean;
  planType: string;
  isActive: boolean;
  roleId: string;
  userType: string;
  phoneNumber: string;
  clientId: string;
  verificationToken: string;
  verificationTokenExpiry: string;
  forgotToken: string | null;
  forgotTokenExpiry: string | null;
  uniqueIdentifier: string;
  companyName: string;
  industry: string | null;
  socketId: string | null;
  organizationId: string;
  createdAt: string;
  settings: UserSettings | null;
}

export interface LoggedInUser {
  id: string;
  clientId: string;
}

export interface ListUsersResponse {
  status: number;
  success: boolean;
  message: string;
  data: UserItem[];
  options: Record<string, any>;
}

export interface UserDropdownItem {
  id: string;
  firstName: string;
  lastName: string;
}

export interface UserListResponse {
  status: number;
  success: boolean;
  message: string;
  data: UserDropdownItem[];
  options: Record<string, any>;
}


export interface OrganizationUserCount {
  organization_id: string;
  userCount: string;
}

export interface OrganizationListResponse {
  status: number;
  success: boolean;
  message: string;
  data: OrganizationUserCount[];
  options: Record<string, any>;
}

export interface CreateUserRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  userType: string;
  phoneNumber?: string;
  companyName?: string;
  industry?: string;
  planId?: number;
  roleId: string | number;
}

export interface CreateUserResponseData {
  id: string | number;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
}

export interface CreateUserResponse {
  status: number;
  success: boolean;
  message: string;
  data: CreateUserResponseData;
  options: Record<string, any>;
}

export interface SendSignUpLinkRequest {
  email: string;
  planType?: string;
  userType?: string;
  roleId?: string;
  planId?: string | number;
}

export interface SendSignUpLinkResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    email: string;
  };
  options: Record<string, any>;
}
export interface UpdateUserResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    id: string | number;
    firstName: string;
    lastName: string;
    email: string;
    isVerified: boolean;
    isActive: boolean;
    userType: string;
    phoneNumber: string;
    companyName: string;
    industry: string | null;
    planType: string;
  };
  options: Record<string, any>;
}

export interface DeleteUserRequest {
  user: {
    id: number;
    userType: string;
    firstName: string;
    lastName: string;
    socketId?: string;
    organizationId?: string;
    clientId?: string;
  };
}

export interface DeleteUserResponse {
  status: number;
  success: boolean;
  message: string;
  data: {};
  options: {};
}




export interface GetUserRequest {
  user: {
    id: number;
    userType: string;
    clientId?: number;
    organizationId?: string;
  };
}

interface Plan {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  features: string;
  numberOfQa: number;
  numberOfDays: string;
  organizationId: string;
  createdBy: string;
  price: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

interface UserPlan {
  id: number;
  userId: number;
  planId: number;
  numberOfDays: string;
  numberOfQa: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  plan: Plan;
}

interface GetUserResponseData {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isVerified: boolean;
  isActive: boolean;
  roleId: string;
  clientId: string;
  organizationId: string;
  phoneNumber: string;
  clientIdentifier: string | null;
  clientFirstName: string | null;
  clientLastName: string | null;
  qaIdentifier: string;
  qaFirstName: string;
  qaLastName: string;
  companyName: string;
  industry: string | null;
  planType: string;
  canEditClientInfo: boolean;
  userType: string;
  userPlans?: UserPlan[];
}

export interface GetUserAPIResponse {
  status: number;
  success: boolean;
  message: string;
  data: GetUserResponseData;
  options: Record<string, never>;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface ChangePasswordSuccessResponse {
  status: number;
  success: boolean;
  message: string;
  data: Record<string, unknown>;
}
export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isVerified: boolean;
  organizationId: string;
  userType: string;
  isActive: boolean;
  createdAt: string;
  settings: {
    canEditClientInfo: boolean;
  } | null;
  qaUserCount: number;
  projectCount: number;
  manualTestCaseCount: number;
  aiTestCaseCount: number;
}


export interface Pagination {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  perPage: number;
}


export interface GetAllUsersSuccessResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    rows: User[];
    pagination: Pagination;
  };
  options: Record<string, unknown>;
}

export interface GenerateQAReportQuery {
  page?: number;
  size?: number;
  sortorder?: "ASC" | "DESC";
  userType?: string;
  projectId?: string;
  clientId?: string;
}

export interface QAReportUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isActive: boolean;
  createdAt: string;
  userType: string;
  organizationId: string;
  projectCount: number;
  testCaseManualCount: number;
  testCaseAICount: number;
  apirunCount: number;
}

export interface GenerateQAReportSuccessResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    findQa: QAReportUser[];
  };
  options: Record<string, unknown>;
}

export interface ConnectJiraIntegrationRequest {
  jiraEmail: string;
  jiraApiToken: string;
  jiraBaseUrl: string;
  projectId: string;
}

export interface JiraProject {
  expand: string;
  self: string;
  id: string;
  key: string;
  name: string;
  avatarUrls?: {
    "48x48"?: string;
    "24x24"?: string;
    "16x16"?: string;
    "32x32"?: string;
  };
  projectTypeKey: string;
  simplified: boolean;
  style: string;
  isPrivate: boolean;
  properties: Record<string, unknown>;
  entityId: string;
  uuid: string;
}

export interface ConnectJiraIntegrationSuccessResponse {
  status: number;
  success: boolean;
  message: string;
  data: JiraProject[];
  options: Record<string, unknown>;
}

export interface UpdateJiraIntegrationSuccessResponse {
  status: number;
  success: boolean;
  message: string;
  data: JiraProject[];
  options: Record<string, unknown>;
}

export interface DeleteJiraIntegrationSuccessResponse {
  status: number;
  success: boolean;
  message: string;
  data: Record<string, never>;
  options: Record<string, unknown>;
}

export interface ListJiraProjectsRequestBody {
  jiraProjectId: string;
}
export interface ListJiraProjectsSuccessResponse {
  status: number;
  success: boolean;
  message: string;
  data: Record<string, never>;
  options: Record<string, unknown>;
}

export interface ListJiraTicketsQuery {
  jiraProjectId: string;
}

export interface JiraTicket {
  key: string;
  summary: string;
  status: string;
  assignee: string;
}

export interface ListJiraTicketsSuccessResponse {
  status: number;
  success: boolean;
  message: string;
  data: JiraTicket[];
  options: Record<string, any>;
}

export interface ResendVerificationLinkRequest {
  email: string;
}

export interface ResendVerificationLinkSuccessResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    email: string;
  };
  options: Record<string, unknown>;
}
