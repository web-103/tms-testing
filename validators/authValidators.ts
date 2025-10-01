import Joi from "joi";

export const globalValidationSchema = {
  email: Joi.string().email().pattern(/^\S*$/).required().messages({
    "string.email": "Enter a valid Email Address",
    "string.pattern.base": "Spaces are not allowed in email address",
    "string.empty": "Email is required",
    "any.required": "Email is required",
  }),

  firstName: Joi.string().alphanum().min(2).max(50).required().messages({
    "string.base": "First name should be a type of text",
    "string.empty": "First name is required",
    "any.required": "First name is required",
    "string.min": "First name should be at least 2 characters",
    "string.max": "First name should be less than 50 characters",
    "string.alphanum":"First name cannot contain special characters"
  }),

  lastName: Joi.string().alphanum().min(2).max(50).optional().allow("").messages({
    "string.base": "Last name should be a type of text",
    "string.empty": "Last name is required",
    "any.required": "Last name is required",
    "string.min": "Last name should be at least 2 characters",
    "string.max": "Last name should be less than 50 characters",
    "string.alphanum":"Last name cannot contain special characters"
  }),

  password: Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_])/)
    .required()
    .messages({
      "string.empty": "Password is required",
      "any.required": "Password is required",
      "string.min": "Password should be at least 8 characters",
      "string.pattern.base":
        "Password must include at least one lowercase, one uppercase letter, and one special character",
    }),

  roleId: Joi.string().optional().messages({
    "string.base": "Role ID must be a string",
    "string.empty": "Role ID is required",
    "any.required": "Role ID is required",
  }),
  companyName: Joi.string().optional().messages({
    "string.base": "companyName must be a string",
    "string.empty": "companyName  is required",
  }),
  industry: Joi.string().allow("", null).optional().messages({
    "string.base": "industry must be a string or null",
  }),
  planType: Joi.string().optional().messages({
    "string.base": "planType a string",
    "string.empty": "planType is required",
    "any.required": "planType is required",
  }),
  token: Joi.string().optional().messages({
    "string.base": "token a string",
    "string.empty": "token is required",
    "any.required": "token is required",
  }),
  phoneNumber: Joi.number().optional().allow("", null),
};

/**
 * Validate User registration details
 */
export const registerUserSchema = Joi.object({
  firstName: globalValidationSchema.firstName,
  lastName: globalValidationSchema.lastName,
  email: globalValidationSchema.email,
  password: globalValidationSchema.password,
  companyName: globalValidationSchema.companyName,
  industry: globalValidationSchema.industry,
  planType: globalValidationSchema.planType,
  token: globalValidationSchema.token,
  phoneNumber: globalValidationSchema.phoneNumber,
});

/**
 * Validate User login details
 */
export const loginUserSchema = Joi.object({
  email: globalValidationSchema.email,
  password: Joi.string().required().messages({
    "string.empty": "Password is required",
    "any.required": "Password is required",
  }),
});

/**
 * Validate the Update User details
 */
export const updateUserSchema = Joi.object({
  firstName: globalValidationSchema.firstName.optional(),
  lastName: globalValidationSchema.lastName.optional(),
  email: globalValidationSchema.email.optional(),
})
  .min(1)
  .messages({
    "object.min": "At least one field must be provided for update",
  });

/**
 * Validate password change
 */
export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required().messages({
    "string.empty": "Current password is required",
    "any.required": "Current password is required",
  }),
  newPassword: globalValidationSchema.password.messages({
    "any.invalid": "New password cannot be same as current password",
  }),
});

/**
 * Connected Account To Jira
 */
export const connectedToJiraSchema = Joi.object({
  jiraEmail: Joi.string().required().messages({
    "string.empty": "jiraEmail is required",
    "any.required": "jiraEmail is required",
  }),
  jiraBaseUrl: Joi.string().required().messages({
    "string.empty": "jiraBaseUrl is required",
    "any.required": "jiraBaseUrl is required",
  }),
  jiraApiToken: Joi.string().required().messages({
    "string.empty": "jiraApiToken is required",
    "any.required": "jiraApiToken is required",
  }),
  projectId: Joi.string().allow(null, "").optional().messages({
    "string.base": "projectId must be a string",
  }),
});

/**
 * Validate forgot password request
 */
export const forgotPasswordSchema = Joi.object({
  email: globalValidationSchema.email,
});

/**
 * Validate password reset
 */
export const resetPasswordSchema = Joi.object({
  token: Joi.string().required().messages({
    "string.empty": "Token is required",
    "any.required": "Token is required",
  }),
  newPassword: globalValidationSchema.password,
});
