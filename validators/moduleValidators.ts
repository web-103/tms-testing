import Joi from "joi";

export const globalValidationSchema = {
    name: Joi.string().trim().min(3).max(100).required().messages({
      "string.base": "Module name must be a text",
      "string.empty": "Module name is required",
      "string.min": "Module name should be at least 3 characters",
      "string.max": "Module name should be at most 100 characters",
      "any.required": "Module name is required",
    }),
  
    description: Joi.string().trim().max(500).optional().allow("").messages({
      "string.base": "Description must be a text",
      "string.max": "Description should be at most 500 characters",
    }),
  
    projectId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required().messages({
      "string.base": "Project ID must be a valid ObjectId",
      "string.empty": "Project ID is required",
      "string.pattern.base": "Project ID must be a valid MongoDB ObjectId",
      "any.required": "Project ID is required",
    }),
  };

// Create Module schema
const createModuleSchema = Joi.object({
  name: globalValidationSchema.name,
  description: globalValidationSchema.description,
  projectId: globalValidationSchema.projectId
});

// Update Module schema: at least one field must be present
const updateModuleSchema = Joi.object({
    name: globalValidationSchema.name.optional(),
    description: globalValidationSchema.description.optional(),
    projectId: globalValidationSchema.projectId.optional()
})
  .min(1)
  .messages({
    "object.min": "At least one field must be provided for update name, description or projectId",
  });

// Validate GET by ID params
const getModuleByIdSchema = Joi.object({
  id: Joi.string().hex().length(24).required().messages({
    "string.base": "Module ID must be a string",
    "string.hex": "Module ID must be a valid ObjectId",
    "string.length": "Module ID must be 24 characters",
    "any.required": "Module ID is required",
  }),
});

/**
 * Exporting Module Validation Schemas
 */
export { createModuleSchema, updateModuleSchema, getModuleByIdSchema };
