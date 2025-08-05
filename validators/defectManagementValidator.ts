import Joi from "joi";

export const globalDefectValidationSchema = {
  title: Joi.string().trim().min(3).max(200).required().messages({
    "string.base": "Title must be a text",
    "string.empty": "Title is required",
    "string.min": "Title should be at least 3 characters",
    "string.max": "Title should be at most 200 characters",
    "any.required": "Title is required",
  }),

  description: Joi.string().trim().max(1000).optional().allow("").messages({
    "string.base": "Description must be a text",
    "string.max": "Description should be at most 1000 characters",
  }),

  status: Joi.string()
    .valid("New", "In-progress", "Closed", "Retest", "Fixed")
    .required()
    .messages({
      "any.only": "Status must be one of: New, In-progress, Closed, Retest",
      "any.required": "Status is required",
    }),

  severity: Joi.string()
    .valid("Minor", "Major", "Critical")
    .required()
    .messages({
      "any.only": "Severity must be one of: Minor, Major, Critical",
      "any.required": "Severity is required",
    }),

  priority: Joi.string().valid("Low", "Medium", "High").required().messages({
    "any.only": "Priority must be one of: Low, Medium, High",
    "any.required": "Priority is required",
  }),

  projectId: Joi.number().integer().required().messages({
    "number.base": "Project ID must be a number",
    "number.integer": "Project ID must be an integer",
    "any.required": "Project ID is required",
  }),

  assignUser: Joi.array()
    .items(
      Joi.number().integer().messages({
        "number.base": "Each assigned user must be a number",
        "number.integer": "Each assigned user must be an integer",
      })
    )
    .optional()
    .messages({
      "array.base": "Assign User must be an array of user IDs",
    }),

  defectIdentifier: Joi.string().trim().max(255).optional().messages({
    "string.base": "Defect Identifier must be a string",
    "string.max": "Defect Identifier should be at most 255 characters",
  }),

  environment: Joi.string().trim().max(255).optional().messages({
    "string.base": "Environment must be a string",
    "string.max": "Environment should be at most 255 characters",
  }),
};

// Create Defect Schema
export const createDefectSchema = Joi.object({
  title: globalDefectValidationSchema.title,
  description: globalDefectValidationSchema.description,
  status: globalDefectValidationSchema.status,
  severity: globalDefectValidationSchema.severity,
  priority: globalDefectValidationSchema.priority,
  projectId: globalDefectValidationSchema.projectId,
  assignUser: globalDefectValidationSchema.assignUser.optional(),
  environment: globalDefectValidationSchema.environment.optional(),
});

// Update Defect Schema – all fields optional, but at least one required
export const updateDefectSchema = Joi.object({
  title: globalDefectValidationSchema.title.optional(),
  description: globalDefectValidationSchema.description.optional(),
  status: globalDefectValidationSchema.status.optional(),
  severity: globalDefectValidationSchema.severity.optional(),
  priority: globalDefectValidationSchema.priority.optional(),
  projectId: globalDefectValidationSchema.projectId.optional(),
  assignUser: globalDefectValidationSchema.assignUser.optional(),
  environment: globalDefectValidationSchema.environment.optional(),
})
  .min(1)
  .messages({
    "object.min": "At least one field must be provided to update the defect.",
  });
