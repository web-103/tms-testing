import Joi from "joi";

// Shared field validations
const globalPlanSchema = {
  name: Joi.string().trim().min(3).max(100).required().messages({
    "string.base": "Plan name must be a text",
    "string.empty": "Plan name is required",
    "string.min": "Plan name should be at least 3 characters",
    "string.max": "Plan name should be at most 100 characters",
    "any.required": "Plan name is required",
  }),
  description: Joi.string().trim().max(500).optional().allow("").messages({
    "string.base": "Description must be a text",
    "string.max": "Description should be at most 500 characters",
  }),
  numberOfQa: Joi.number().integer().min(0).required().messages({
    "number.base": "Number of Q&A must be a number",
    "number.integer": "Number of Q&A must be an integer",
    "number.min": "Number of Q&A cannot be negative",
  }),
  numberOfProject: Joi.number().integer().min(0).required().messages({
    "number.base": "Number of Project must be a number",
    "number.integer": "Number of Project must be an integer",
    "number.min": "Number of Project cannot be negative",
  }),
  numberOfTestCases: Joi.number().integer().min(0).required().messages({
    "number.base": "Number of Test Cases must be a number",
    "number.integer": "Number of Test Cases must be an integer",
    "number.min": "Number of Test Cases cannot be negative",
  }),
  isActive: Joi.boolean().optional().messages({
    "boolean.base": "isActive must be a boolean",
  }),
};

// Schema for creating a Plan
const createPlanSchema = Joi.object({
  name: globalPlanSchema.name,
  description: globalPlanSchema.description,
  numberOfQa: globalPlanSchema.numberOfQa,
  numberOfProject: globalPlanSchema.numberOfProject,
  numberOfTestCases: globalPlanSchema.numberOfTestCases,
  isActive: globalPlanSchema.isActive,
});

// Schema for updating a Plan: at least one field must be present
const updatePlanSchema = Joi.object({
  name: globalPlanSchema.name.optional(),
  description: globalPlanSchema.description.optional(),
  numberOfQa: globalPlanSchema.numberOfQa.optional(),
  numberOfProject: globalPlanSchema.numberOfProject.optional(),
  numberOfTestCases: globalPlanSchema.numberOfTestCases.optional(),
  isActive: globalPlanSchema.isActive.optional(),
})
  .or("name", "description", "numberOfQa", "numberOfProject", "numberOfTestCases", "isActive")
  .messages({
    "object.missing":
      "At least one field (name, description, numberOfQa,numberOfProject, numberOfTestCases, isActive) must be provided for update",
  });

const updatePlanStatusSchema = Joi.object({
  isActive: globalPlanSchema.isActive.required(),
});

export { createPlanSchema, updatePlanSchema, updatePlanStatusSchema };
