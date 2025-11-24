import dotenv from "dotenv";

dotenv.config();
export const CONSTANT = {
  letters: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  INTERNAL_SERVER_ERROR: "Internal server error.",
  AUTH: {
    EMAIL_REQUIRED: "Email is required.",
    PASSWORD_REQUIRED: "Password is required.",
    PASSWORD_INVALID: "Password format is invalid.",
    EMAIL_INVALID: "Email format is invalid.",
    EMAIL_ALREADY_EXIST: "This email is already registered.",
    SUCCESS_USER_REGISTER: "User registered successfully.",
    SUCCESS_USER_LOGIN: "User login successful.",
    INTERNAL_SERVER_ERROR: "Internal server error.",
    USER_NOT_VERIFIED: "User is not verified.",
    USER_NOT_ACTIVE: "User is Not Active",
    INVALID_EMAIL_OR_PASSWORD: "Invalid email or password.",
    TOKEN_REQUIRED: "Token is required.",
    INVALID_TOKEN: "Invalid or expired token.",
    TOKEN_EXPIRED: "Token has expired.",
    EMAIL_VERIFIED: "Email verified successfully.",
    EMAIL_VERIFIED_SUCCESS: "Your email has been successfully verified.",
    USER_NOT_FOUND: "User not found.",
    PASSWORD_RESET_EMAIL_SENT:
      "Password reset link has been sent to your email.",
    TOKEN_AND_PASSWORD_REQUIRED: "Token and new password are required.",
    PASSWORD_RESET_SUCCESS: "Password reset successfully.",
    PASSWORDS_REQUIRED: "Current and new passwords are required.",
    OLD_PASSWORD_INCORRECT: "The current password is incorrect.",
    PASSWORD_CHANGED: "Password changed successfully.",
    PASSWORD_CHANGED_SUCCESS: "Your password has been updated successfully.",
    CLIENT_DEACTIVATED: "Client Admin account has been deactivated.",
    USER_NOT_REGISTERED: "User is not registered",
    CANNOT_DELETE_LAST_SUPER_ADMIN: "Cannot delete the last Super Admin.",
    CANNOT_DELETE_LAST_CLIENT_ADMIN: "Cannot delete the last Client Admin.",
    CANNOT_DELETE_LAST_QA: "Cannot delete the last Qa.",
    TEMP_PASSS_NOT_MATCH: "Temporary password does not match.",
    CLIENT_DEACTIVATE_QA:
      "Client admin has been deactivate so cannot use TMS ONE",
    ENCRYPED_DETAILS: "Details Are encrypted",
    USER_ALREADY_REGISTERED: "User is already registered",
  },
  MODULE: {
    MODULE_FETCH_SUCCESS: "Modules fetched successfully.",
    MOUDLE_FETCH_FAILED: "Failed to fetch Modules.",
    MODULE_NOT_FOUND: "Module not found.",
    MODULE_DELETE_SUCCESS: "Module deleted successfully.",
    MODULE_DELETE_FAILED: "Failed to delete Module.",
    MODULE_ALREADY_EXISTS: "A module with that name already exists.",
    MODULE_CREATION_SUCCESS: "Module created successfully.",
    MODULE_UPDATE_SUCCESS: "Module updated successfully.",
    MODULE_CREATION_FAILED: "Module Creation Failed",
    MODULE_LINKED_TEST_SUITS: "Module has linked test suite, cannot delete.",
  },
  TEST_SUITS: {
    TEST_SUITS_FETCH_FAILED: "Failed to fetch Test Suites.",
    TEST_SUITS_FETCH_SUCCESS: "Test Suites fetched successfully.",
    TEST_SUITS_NOT_FOUND: "Test Suites not found.",
    TEST_SUITS_DELETE_SUCCESS: "Test Suites deleted successfully.",
    TEST_SUITS_DELETE_FAILED: "Failed to delete Test Suites.",
    TEST_SUITS_ALREADY_EXISTS: "A Test Suite with that name already exists.",
    TEST_SUITS_CREATION_SUCCESS: "Test Suites created successfully.",
    TEST_SUITS_UPDATE_SUCCESS: "Test Suites updated successfully.",
    TEST_SUITS_LINKED_TEST_CASES:
      "Test Suite has linked test cases, cannot delete.",
  },
  PLAN: {
    MAX_PLAN_LIMIT: 10,
    PLAN_ALREADY_EXISTS: "Plan already exists.",
    PLAN_CREATION_SUCCESS: "Plan created successfully.",
    PLAN_CREATION_FAILED: "Failed to create plan.",
    PLAN_FETCH_SUCCESS: "Plans fetched successfully.",
    PLAN_FETCH_FAILED: "Failed to fetch plans.",
    PLAN_FETCH_BY_ID_SUCCESS: "Plan fetched successfully.",
    PLAN_FETCH_BY_ID_FAILED: "Failed to fetch plan.",
    PLAN_NOT_FOUND: "Plan not found.",
    PLAN_UPDATE_SUCCESS: "Plan updated successfully.",
    PLAN_STATUS_UPDATE_SUCCESS: "Plan status updated successfully.",
    PLAN_UPDATE_FAILED: "Failed to update plan.",
    PLAN_DELETE_SUCCESS: "Plan deleted successfully.",
    PLAN_DELETE_FAILED: "Failed to delete plan.",
    PLAN_ALREADY_ASSIGN: "Plan already assign to another users.",
    CAN_NOT_CREATE_MORE_THAN_FIVE_PLAN: "Only 5 plans can be active at a time.",
    PLAN_EXPIRED: "Your plan has expired.",
  },
  PERMISSION: {
    PERMISSION_ALREADY_EXISTS: "Permission already exists.",
    PERMISSION_CREATION_SUCCESS: "Permission created successfully.",
    PERMISSION_CREATION_FAILED: "Failed to create permission.",
    PERMISSION_FETCH_SUCCESS: "Permissions fetched successfully.",
    PERMISSION_FETCH_FAILED: "Failed to fetch permissions.",
    PERMISSION_FETCH_BY_ID_SUCCESS: "Permission fetched successfully.",
    PERMISSION_FETCH_BY_ID_FAILED: "Failed to fetch permission.",
    PERMISSION_NOT_FOUND: "Permission not found.",
    PERMISSION_UPDATE_SUCCESS: "Permission updated successfully.",
    PERMISSION_UPDATE_FAILED: "Failed to update permission.",
    PERMISSION_DELETE_SUCCESS: "Permission deleted successfully.",
    PERMISSION_DELETE_FAILED: "Failed to delete permission.",
    PERMISSION_DELETE_BLOCKED: "Cannot delete permission assigned to roles.",
  },
  ROLE_PERMISSION: {
    ROLE_PERMISSION_ALREADY_EXISTS:
      "This permission is already assigned to the role.",
    ROLE_PERMISSION_CREATION_SUCCESS:
      "Permission assigned to role successfully.",
    ROLE_PERMISSION_CREATION_FAILED: "Failed to assign permission to role.",
    ROLE_PERMISSION_FETCH_SUCCESS:
      "Role–Permission records fetched successfully.",
    ROLE_PERMISSION_FETCH_FAILED: "Failed to fetch role–permission records.",
    ROLE_PERMISSION_FETCH_BY_ID_SUCCESS:
      "Role–Permission record fetched successfully.",
    ROLE_PERMISSION_FETCH_BY_ID_FAILED:
      "Failed to fetch role–permission record.",
    ROLE_PERMISSION_NOT_FOUND: "Role–Permission record not found.",
    ROLE_PERMISSION_UPDATE_SUCCESS:
      "Role–Permission record updated successfully.",
    ROLE_PERMISSION_UPDATE_FAILED: "Failed to update role–permission record.",
    ROLE_PERMISSION_DELETE_SUCCESS:
      "Permission unassigned from role successfully.",
    ROLE_PERMISSION_DELETE_FAILED: "Failed to unassign permission from role.",
  },
  ROLE: {
    ROLE_ALREADY_EXISTS: "A Role with that name already exists.",
    ROLE_CREATION_SUCCESS: "Role created successfully.",
    ROLE_CREATION_FAILED: "Failed to create Role.",
    ROLE_FETCH_SUCCESS: "Roles fetched successfully.",
    ROLE_FETCH_FAILED: "Failed to fetch Roles.",
    ROLE_FETCH_BY_ID_SUCCESS: "Role fetched successfully.",
    ROLE_FETCH_BY_ID_FAILED: "Failed to fetch Role.",
    ROLE_NOT_FOUND: "Role not found.",
    ROLE_UPDATE_SUCCESS: "Role updated successfully.",
    ROLE_UPDATE_FAILED: "Failed to update Role.",
    ROLE_DELETE_SUCCESS: "Role deleted successfully.",
    ROLE_DELETE_FAILED: "Failed to delete Role.",
    ROLE_SERVER_ERROR: "Internal server error.",
    ROLE_ALREADY_ASSIGNED: "Role Is alerady assigned to the user.",
  },
  USER: {
    USER_DEFAULT_COMPANY_NAME: "--",
    USER_DEFAULT_NAME: "--",
    USER_ALREADY_EXISTS: "A user with this email already exists.",
    USER_CREATION_SUCCESS: "User created successfully.",
    USER_CREATION_FAILED: "Failed to create the user. Please try again.",
    USER_UPDATED_SUCCESSFULLY: "User updated successfully.",
    USER_UPDATE_FAILED: "Failed to update the user. Please try again.",
    USER_NOT_FOUND: "User not found.",
    USER_TYPE_FOUND: "User type found.",
    UNAUTHORIZED_ROLE_UPDATE:
      "You are not authorized to assign the super_admin role.",
    UNAUTHORIZED_SUPER_ADMIN_DEMOTION:
      "You are not authorized to change the role of a super_admin.",
    USER_NOT_FOUND_OR_ALREADY_DELETED: "User not found or already deleted.",
    USER_DELETED_SUCCESSFULLY: "User deleted successfully.",
    USER_DELETION_FAILED: "Failed to delete the user. Please try again.",
    USER_FETCHED_SUCCESSFULLY: "User fetched successfully.",
    USER_FETCH_FAILED: "Failed to fetch the user.",
    USERS_FETCHED_SUCCESSFULLY: "Users fetched successfully.",
    USERS_FETCH_FAILED: "Failed to fetch users.",
    USERS_UPDATE_SUCCESS: "User Updated Successfully.",
    USER_CANNOT_DELETE: "User Cannot be deleted.",
    EMAIL_VERIFICATION_SEND_SUCCESS:
      "Email Verification link has been send to your email",
    USER_ALREADY_VERIFIED: "User already verified",
    USER_EMAIL_ALREADY_EXIST: "Email already exists",
    USER_NOT_ACCEPTED_INVITATION: "User still didn't accepted the invitation",
    USER_ALREADY_CONNECTED_JIRA: "User is Already connected to jira",
    USER_CONNECTED_JIRA_SUCCESS: "SuccessFully Connected To Jira Account.",
    USER_CONNECTED_JIRA_FAILED:
      "Connection to Jira failed. Please verify your credentials and try again.",
    USER_JIRA_INTERNAL_SERVER_ERROR:
      "Something went wrong while connecting to jira account.",
    USER_UPDATED_JIRA_SUCCESS: "User Successfully updated the jira details",
    USER_DELETE_JIRA_SUCCESS: "Jira Integration deleted successfully",
  },
  TEST_CASE: {
    TEST_CASE_CREATION_SUCCESS: "Test Case created successfully.",
    TEST_CASES_FETCH_SUCCESS: "Test Cases fetched successfully.",
    TEST_CASE_NOT_FOUND: "Test Case not found.",
    TEST_CASE_FETCH_SUCCESS: "Test Case fetched successfully.",
    TEST_CASE_UPDATE_SUCCESS: "Test Case updated successfully.",
    TEST_CASE_DELETE_SUCCESS: "Test case deleted successfully.",
    TEST_CASE_ALREADY_EXISTS: "Test Case already exists.",
    FILE_UPLOAD_SUCCESS: "File uploaded successfully.",
    FILE_UPLOAD_FAILED: "Failed to upload file.",
    FILE_NOT_FOUND: "File not found.",
    FILE_UPLOAD_ERROR: "File upload error",
    FILE_SIZE_EXCEEDED: "File size exceeded the limit.",
    FILE_TYPE_NOT_SUPPORTED: "File type not supported.",
    FILE_SIZE_LIMIT_EXCEEDED: "File size limit exceeded.",
    TEST_CASE_TYPE_ENUM: {
      MANUAL: "MANUAL",
      AI: "AI",
      IMPORTED: "IMPORTED",
      AUTOMATED: "AUTOMATED",
    },
    FILE_PROCESS_SUCCESS: "File processed successfully",
    FILE_PROCESS_FAILED: "File processing failed",
    ONLY_CSV_FILE: "Only CSV files are allowed.",
    ALLOWED_FILE_TYPES: ["image/jpeg", "image/png", "video/mp4", "video/webm"],
    FILE_SIZE_LIMIT: 100 * 1024 * 1024, // 100 MB
  },
  TAGS: {
    TAG_ALREADY_EXISTS: "Tag already exists.",
    TAG_CREATION_SUCCESS: "Tag created successfully.",
    TAG_FETCH_SUCCESS: "Tags fetched successfully.",
    TAG_FETCH_BY_ID_SUCCESS: "Tag fetched by ID successfully.",
    TAG_UPDATE_SUCCESS: "Tag updated successfully.",
    TAG_DELETE_SUCCESS: "Tag deleted successfully.",
    TAG_NOT_FOUND: "Tag not found.",
    TAG_CANNOT_BE_DELETED:
      "Tag cannot be deleted. already assigned to test cases.",
  },
  JIRA: {
    JIRA_REST_API_VERSION: "3",
  },
  DEFECT: {
    DEFECT_FETCH_SUCCESS: "Defects fetched successfully.",
    DEFECT_FETCH_BY_ID_SUCCESS: "Defect fetched successfully.",
    DEFECT_NOT_FOUND: "Defect not found.",
    DEFECT_DELETE_SUCCESS: "Defect deleted successfully.",
    DEFECT_DELETE_FAILED: "Failed to delete defect.",
    DEFECT_ALREADY_EXISTS: "A defect with that title already exists.",
    DEFECT_CREATION_SUCCESS: "Defect created successfully.",
    DEFECT_CREATION_FAILED: "Failed to create defect.",
    DEFECT_UPDATE_SUCCESS: "Defect updated successfully.",
    DEFECT_UPDATE_FAILED: "Failed to update defect.",
    DEFECT_LINKED_ENTITIES: "Defect has linked entities and cannot be deleted.",
    DEFECT_PRIORITY_SUCCESS: "Defect priorities fetched successfully",
    DEFECT_STATUS_SUCCESS: "Defect statuses fetched successfully",
    DEFECT_SEVERITY_SUCCESS: "Defect severities fetched successfully",
  },
  WIKI: {
    WIKI_FETCH_SUCCESS: "Wiki pages fetched successfully.",
    WIKI_FETCH_BY_ID_SUCCESS: "Wiki page fetched successfully.",
    WIKI_FETCH_FAILED: "Failed to fetch wiki pages.",
    WIKI_NOT_FOUND: "Wiki page not found.",
    WIKI_DELETE_SUCCESS: "Wiki page deleted successfully.",
    WIKI_DELETE_FAILED: "Failed to delete wiki page.",
    WIKI_ALREADY_EXISTS: "A wiki page with that title already exists.",
    WIKI_CREATION_SUCCESS: "Wiki page created successfully.",
    WIKI_UPDATE_SUCCESS: "Wiki page updated successfully.",
    WIKI_CREATION_FAILED: "Wiki page creation failed.",
  },
};

export const USERTYPES = {
  SUPER_ADMIN: "super_admin",
  CLIENT_ADMIN: "client_admin",
  QA: "qa_user",
  ADMIN: "admin",
};

export const _statuscode = {
  SUCCESS: 200,
  CREATED: 201,
  ERROR: 500,
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  VALIDATON_ERROR: 422,
  UNAUTHORISED: 401,
  FORBIDDEN: 403,
};

export const USER = {
  USER_ALREADY_EXISTS: "A user with this email already exists.",
  USER_CREATION_SUCCESS: "User created successfully.",
  USER_CREATION_FAILED: "Failed to create the user. Please try again.",
  USER_UPDATED_SUCCESSFULLY: "User updated successfully.",
  USER_UPDATE_FAILED: "Failed to update the user. Please try again.",
  USER_NOT_FOUND: "User not found.",
  UNAUTHORIZED_ROLE_UPDATE:
    "You are not authorized to assign the super_admin role.",
  UNAUTHORIZED_SUPER_ADMIN_DEMOTION:
    "You are not authorized to change the role of a super_admin.",
  USER_NOT_FOUND_OR_ALREADY_DELETED: "User not found or already deleted.",
  USER_DELETED_SUCCESSFULLY: "User deleted successfully.",
  USER_DELETION_FAILED: "Failed to delete the user. Please try again.",
  USER_FETCHED_SUCCESSFULLY: "User fetched successfully.",
  USER_FETCH_FAILED: "Failed to fetch the user.",
  USERS_FETCHED_SUCCESSFULLY: "Users fetched successfully.",
  USERS_FETCH_FAILED: "Failed to fetch users.",
  UNAUTHORIZED_USER_UPDATE: "Unauthorized to update this user",
};

export const AUTH = {
  EMAIL_REQUIRED: "Email is required.",
  PASSWORD_REQUIRED: "Password is required.",
  PASSWORD_INVALID: "Password format is invalid.",
  EMAIL_INVALID: "Email format is invalid.",
  EMAIL_ALREADY_EXIST: "This email is already registered.",
  SUCCESS_USER_REGISTER: "User registered successfully.",
  SUCCESS_USER_LOGIN: "User login successful.",
  INTERNAL_SERVER_ERROR: "Internal server error.",
  USER_NOT_VERIFIED: "User is not verified.",
  INVALID_EMAIL_OR_PASSWORD: "Invalid email or password.",
  TOKEN_REQUIRED: "Token is required.",
  INVALID_TOKEN: "Invalid or expired token.",
  TOKEN_EXPIRED: "Token has expired.",
  EMAIL_VERIFIED: "Email verified successfully.",
  EMAIL_VERIFIED_SUCCESS: "Your email has been successfully verified.",
  USER_NOT_FOUND: "User not found.",
  PASSWORD_RESET_EMAIL_SENT: "Password reset link has been sent to your email.",
  TOKEN_AND_PASSWORD_REQUIRED: "Token and new password are required.",
  PASSWORD_RESET_SUCCESS: "Password reset successfully.",
  PASSWORDS_REQUIRED: "Current and new passwords are required.",
  OLD_PASSWORD_INCORRECT: "The current password is incorrect.",
  PASSWORD_CHANGED: "Password changed successfully.",
  PASSWORD_CHANGED_SUCCESS: "Your password has been updated successfully.",
};

export const MIDDLEWARE = {
  TOKEN_REQUIRED: "Authorization token is required",
  TOKEN_EXPIRED: "Token has expired",
  INVALID_TOKEN: "Invalid token",
  USER_NOT_FOUND: "User not found",
  AUTHENTICATION_ERROR: "Authentication error",
  UNAUTHORIZED: "You donot have access to this route",
  PERMISSION_NOT_FOUND: "Permission not found",
  FORBIDDEN: "Access forbidden",
  AUTHORIZATION_ERROR: "Authorization error",
  USER_PLAN_CHECK: "No active plan found. Access denied.",
  RATE_LIMIT_EXCEEDED: "Too many requests, please try again later.",
  SUPER_ADMIN_ONLY: "Not authorized to access this route.",
};

export const JOIVALIDATION = {
  VALIDATION_ERROR: "Validation failed",
  INTERNAL_SERVER_ERROR: "Internal server error",
};

export const PROJECT = {
  PROJECT_ALREADY_EXISTS: "Project already exists.",
  PROJECT_CREATION_SUCCESS: "Project created successfully.",
  PROJECT_CREATION_FAILED: "Failed to create project.",
  PROJECT_FETCH_SUCCESS: "Projects fetched successfully.",
  PROJECT_FETCH_FAILED: "Failed to fetch projects.",
  PROJECT_FETCH_BY_ID_SUCCESS: "Project fetched successfully.",
  PROJECT_FETCH_BY_ID_FAILED: "Failed to fetch project.",
  PROJECT_UPDATE_SUCCESS: "Project updated successfully.",
  PROJECT_UPDATE_FAILED: "Failed to update project.",
  PROJECT_DELETE_SUCCESS: "Project deleted successfully.",
  PROJECT_DELETE_FAILED: "Failed to delete project.",
  PROJECT_NOT_FOUND: "Project not found.",
  PROJECT_LINKED_WITH_MODULES:
    "Project has Contains data therefor cannot be delete.",
  PROJECT_UNAUTHORIZED_ACCESS: "You are not authorized to access this project",
};

export const ROLE = {
  SUPER_ADMIN: "Super Admin",
  CLIENT_ADMIN: "Client Admin",
  NORMAL_DEVELOPER: "User",
};

export const PLAN = {
  PLAN_ALREADY_EXISTS: "Plan already exists.",
  PLAN_CREATION_SUCCESS: "Plan created successfully.",
  PLAN_CREATION_FAILED: "Failed to create plan.",
  PLAN_FETCH_SUCCESS: "Plans fetched successfully.",
  PLAN_FETCH_FAILED: "Failed to fetch plans.",
  PLAN_FETCH_BY_ID_SUCCESS: "Plan fetched successfully.",
  PLAN_FETCH_BY_ID_FAILED: "Failed to fetch plan.",
  PLAN_NOT_FOUND: "Plan not found.",
  PLAN_UPDATE_SUCCESS: "Plan updated successfully.",
  PLAN_UPDATE_FAILED: "Failed to update plan.",
  PLAN_DELETE_SUCCESS: "Plan deleted successfully.",
  PLAN_DELETE_FAILED: "Failed to delete plan.",
};

export const TestCaseStatus = {
  PUBLISHED: "Published",
  PASS: "Pass",
  FAIL: "Fail",
  BLOCKED: "Blocked",
  SKIPPED: "Skipped",
  DRAFT: "Draft",
};

export const rolesToCreate = [
  {
    name: "Admin",
    description: "Admin Role",
  },
  { name: "Qa", description: "QA Role" },
];

export const roleSlug = {
  QA: "qa",
  ADMIN: "admin",
};

export const NOTIFICATION_TYPE = {
  DEFECT: "defect",
};

export const restrictedModulesByRole = {
  [roleSlug.QA]: ["Role", "Permission", "RolePermission", "Plans"],
  [roleSlug.ADMIN]: ["Plans"],
};

export const AWS_CONFIG = {
  apiVersion: "2006-03-01",
  signatureVersion: "v4",
};

export const SOCKET_NAMESPACE = `/${process.env.SOCKET_URL}/socket.io`;

export const FONT_FAMILY = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;

export const allowedTestCaseType = ["Published"];

export const PLANTYPE = {
  FREE: "starter-plan",
  PRO: "pro-plan",
  ENTERPRISE: "enterprise-plan",
};

export const USER_FREE_PLAN_DAYS = 5;

export const SIGN_IN_TYPE = {
  MANUAL: "manual",
  BY_INVITE: "by_invite",
};

export const GITHUBAPIURL = "https://api.github.com";

export const ENVIRONMENTS = {
  DEVELOPMENT: "development",
  PRODUCTION: "production",
};
