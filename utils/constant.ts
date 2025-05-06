export const CONSTANT = {
  SIGNUP_VERFICATION_TOKEN_VERIFICATION_EXPIRY: "24h",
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
  },
  TEST_SUITS: {
    TEST_SUITS_FETCH_FAILED: "Failed to fetch Test Suits.",
    TEST_SUITS_FETCH_SUCCESS: "Test Suits fetched successfully.",
    TEST_SUITS_NOT_FOUND: "Test Suits not found.",
    TEST_SUITS_DELETE_SUCCESS: "Test Suits deleted successfully.",
    TEST_SUITS_DELETE_FAILED: "Failed to delete Test Suits.",
    TEST_SUITS_ALREADY_EXISTS: "A Test Suits with that name already exists.",
    TEST_SUITS_CREATION_SUCCESS: "Test Suits created successfully.",
    TEST_SUITS_UPDATE_SUCCESS: "Test Suits updated successfully.",
  },
};

export const _statuscode = {
  SUCCESS: 200,
  CREATED: 201,
  ERROR: 500,
  BAD_REQUEST: 400,
  NOT_FOUND: 404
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
  UNAUTHORIZED: "Unauthorized access",
  PERMISSION_NOT_FOUND: "Permission not found",
  FORBIDDEN: "Access forbidden",
  AUTHORIZATION_ERROR: "Authorization error",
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
