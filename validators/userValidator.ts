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

  lastName: Joi.string().alphanum().min(2).max(50).required().messages({
    "string.base": "Last name should be a type of text",
    "string.empty": "Last name is required",
    "any.required": "Last name is required",
    "string.min": "Last name should be at least 2 characters",
    "string.max": "Last name should be less than 50 characters",
    "string.alphanum":"Last name cannot contain special characters"
  }),

  password: Joi.string()
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{8,}$/)
    .required()
    .messages({
      "string.empty": "Password is required",
      "any.required": "Password is required",
      "string.pattern.base":
        "Password must include at least one lowercase, one uppercase letter, and one special character",
      "string.min": "Password should be at least 8 characters",
    }),

  userType: Joi.string().required().messages({
    "string.base": "userType must be a string",
    "string.empty": "userType is required",
    "any.required": "userType is required",
  }),

  phoneNumber: Joi.string().allow("").required().messages({
    "string.base": "phoneNumber must be a string",
    "any.required": "phoneNumber is required",
  }),
  companyName: Joi.string().optional().messages({
    "string.base": "companyName must be a string",
    "string.empty": "companyName  is required",
    "any.required": "companyName is required",
  }),
  industry: Joi.string().allow("", null).optional().messages({
    "string.base": "industry must be a string or null",
  }),
  planType: Joi.string().optional().messages({
    "string.base": "planType a string",
    "string.empty": "planType is required",
    "any.required": "planType is required",
  }),
  planId: Joi.string().optional().messages({
    "string.base": "planId a string",
    "string.empty": "planId is required",
  }),
  roleId: Joi.string().optional().messages({
    "string.base": "roleId a string",
    "string.empty": "roleId is required",
    "any.required": "roleId is required",
  }),
};

/**
 * Validate User registration details
 */
export const createUserSchema = Joi.object({
  firstName: globalValidationSchema.firstName,
  lastName: globalValidationSchema.lastName,
  email: globalValidationSchema.email,
  password: globalValidationSchema.password,
  userType: globalValidationSchema.userType,
  phoneNumber: globalValidationSchema.phoneNumber.optional(),
  companyName: globalValidationSchema.companyName,
  industry: globalValidationSchema.industry.optional(),
  planType: globalValidationSchema.planType.optional(),
  planId: globalValidationSchema.planId.optional(),
  roleId: globalValidationSchema.roleId.optional(),
});

export const updateUserSchema = Joi.object({
  firstName: globalValidationSchema.firstName.optional(),
  lastName: globalValidationSchema.lastName.optional(),
  userType: globalValidationSchema.userType.optional(),
  phoneNumber: globalValidationSchema.phoneNumber.optional(),
  isActive: Joi.boolean().allow(true, false).optional(),
  companyName: globalValidationSchema.companyName.optional(),
  industry: globalValidationSchema.industry.optional(),
  planType: globalValidationSchema.planType.optional(),
  planId: globalValidationSchema.planId.optional(),
  oldEmail: globalValidationSchema.email.optional(),
  email: globalValidationSchema.email.optional(),
  roleId: globalValidationSchema.roleId.optional(),
  canEditClientInfo: Joi.boolean().optional(),
})
  .min(1)
  .messages({
    "object.min": "At least one field must be provided for update",
  });

export const createUserSignUpLinkSchema = Joi.object({
  email: globalValidationSchema.email,
  planType: globalValidationSchema.planType.optional(),
  userType: globalValidationSchema.userType.optional(),
  roleId: globalValidationSchema.roleId.optional(),
  planId: globalValidationSchema.planId.optional(),
});
