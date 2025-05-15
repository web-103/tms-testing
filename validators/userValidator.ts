import Joi from "joi";

export const globalValidationSchema = {
  email: Joi.string().email().pattern(/^\S*$/).required().messages({
    "string.email": "Enter a valid Email Address",
    "string.pattern.base": "Spaces are not allowed in email address",
    "string.empty": "Email is required",
    "any.required": "Email is required",
  }),

  firstName: Joi.string().min(2).max(50).required().messages({
    "string.base": "First name should be a type of text",
    "string.empty": "First name is required",
    "any.required": "First name is required",
    "string.min": "First name should be at least 2 characters",
    "string.max": "First name should be less than 50 characters",
  }),

  lastName: Joi.string().min(2).max(50).required().messages({
    "string.base": "Last name should be a type of text",
    "string.empty": "Last name is required",
    "any.required": "Last name is required",
    "string.min": "Last name should be at least 2 characters",
    "string.max": "Last name should be less than 50 characters",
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

  roleId: Joi.string().required().messages({
    "string.base": "Role ID must be a string",
    "string.empty": "Role ID is required",
    "any.required": "Role ID is required",
  }),

  phoneNumber: Joi.string().required().messages({
    "string.base": "phoneNumber must be a string",
    "string.empty": "phoneNumber is required",
    "any.required": "phoneNumber is required",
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
  roleId: globalValidationSchema.roleId,
  phoneNumber: globalValidationSchema.phoneNumber.optional(),
});

export const updateUserSchema = Joi.object({
  firstName: globalValidationSchema.firstName.optional(),
  lastName: globalValidationSchema.lastName.optional(),
  roleId: globalValidationSchema.roleId.optional(),
  phoneNumber: globalValidationSchema.phoneNumber.optional(),
  isActive: Joi.boolean().allow(true, false).optional()
})
  .min(1)
  .messages({
    "object.min": "At least one field must be provided for update",
  });
