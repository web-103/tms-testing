import Joi from "joi";

export const globalValidationSchema = {
    name: Joi.string().trim().min(3).max(100).required().messages({
      "string.base": "Test Suits name must be a text",
      "string.empty": "Test Suits name is required",
      "string.min": "Test Suits name should be at least 3 characters",
      "string.max": "Test Suits name should be at most 100 characters",
      "any.required": "Test Suits name is required",
    }),
  
    description: Joi.string().trim().max(500).optional().allow("").messages({
      "string.base": "Description must be a text",
      "string.max": "Description should be at most 500 characters",
    }),
  
    moduleId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required().messages({
      "string.base": "Module ID must be a valid ObjectId",
      "string.empty": "Module ID is required",
      "string.pattern.base": "Module ID must be a valid MongoDB ObjectId",
      "any.required": "Module ID is required",
    }),
  };

// Create Module schema
const createTestSuitsSchema = Joi.object({
  name: globalValidationSchema.name,
  description: globalValidationSchema.description,
  moduleId: globalValidationSchema.moduleId
});

// Update Module schema: at least one field must be present
const updateTestSuitsSchema = Joi.object({
    name: globalValidationSchema.name.optional(),
    description: globalValidationSchema.description.optional(),
    moduleId: globalValidationSchema.moduleId.optional()
})
  .min(1)
  .messages({
    "object.min": "At least one field must be provided for update name, description or moduleId",
  });

// Validate GET by ID params
const getTestSuitsByIdSchema = Joi.object({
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
export { createTestSuitsSchema, updateTestSuitsSchema, getTestSuitsByIdSchema };
