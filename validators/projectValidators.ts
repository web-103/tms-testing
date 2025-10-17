import { language } from "googleapis/build/src/apis/language";
import Joi from "joi";

export const globalValidationSchema = {
  name: Joi.string().trim().min(3).max(100).required().messages({
    "string.base": "Project name must be a text",
    "string.empty": "Project name is required",
    "string.min": "Project name should be at least 3 character",
    "string.max": "Project name should be at most 100 characters",
    "any.required": "Project name is required",
  }),

  description: Joi.string().trim().max(5000).optional().allow("").messages({
    "string.base": "Description must be a text",
    "string.max": "The description must be no more than 5000 characters",
  }),

  startDate: Joi.date().optional().iso().allow(null, "").messages({
    "date.base": "Start date must be a valid ISO date",
  }),

  endDate: Joi.date()
    .optional()
    .iso()
    .allow(null, "")
    .greater(Joi.ref("startDate"))
    .messages({
      "date.base": "End date must be a valid ISO date",
      "date.greater": "End date must be after start date",
    }),

  tags: Joi.string().trim().max(50),

  isArchive: Joi.boolean().optional().messages({
    "boolean.base": "isArchive must be a boolean",
  }),
  language: Joi.string().optional().messages({
    "string.base": "language must be a string",
  }),
};

// Create Project schema
const createProjectSchema = Joi.object({
  name: globalValidationSchema.name,
  description: globalValidationSchema.description,
  startDate: globalValidationSchema.startDate,
  endDate: globalValidationSchema.endDate,
  language: globalValidationSchema.language,
  isArchive: globalValidationSchema.isArchive,
  assignUser: Joi.array().items(Joi.number()).optional(),
});

// Update Project schema: at least one field must be present
const updateProjectSchema = Joi.object({
  name: globalValidationSchema.name.optional(),
  description: globalValidationSchema.description.optional(),
  language: globalValidationSchema.language,
  startDate: globalValidationSchema.startDate,
  endDate: globalValidationSchema.endDate,
  tags: globalValidationSchema.tags.optional(),
  isArchive: globalValidationSchema.isArchive.optional(),
  assignUser: Joi.array().items(Joi.number()).optional(),
  removeUser: Joi.array().items(Joi.number()).optional(),
})
  .min(1)
  .messages({
    "object.min": "At least one field must be provided for update",
  });

// Validate GET by ID params
const getProjectByIdSchema = Joi.object({
  id: Joi.string().hex().length(24).required().messages({
    "string.base": "Project ID must be a string",
    "string.hex": "Project ID must be a valid ObjectId",
    "string.length": "Project ID must be 24 characters",
    "any.required": "Project ID is required",
  }),
});

/**
 * Exporting Project Validation Schemas
 */
export { createProjectSchema, updateProjectSchema, getProjectByIdSchema };
