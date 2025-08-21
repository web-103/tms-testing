import { access } from "fs";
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
  numberOfDays: Joi.number().integer().min(0).required().messages({
    "number.base": "Number of Days must be a number",
    "number.integer": "Number of Days must be an integer",
    "number.min": "Number of Days cannot be negative",
  }),
  numberOfQa: Joi.number().integer().min(0).required().messages({
    "number.base": "Number of Q&A must be a number",
    "number.integer": "Number of Q&A must be an integer",
    "number.min": "Number of Q&A cannot be negative",
  }),
  isActive: Joi.boolean().optional().messages({
    "boolean.base": "isActive must be a boolean",
  }),
  features: Joi.required(), // allow any keys inside features
  accessModules: Joi.required(),
  price: Joi.string().optional().messages({
    "string.base": "Price must be a text",
  }),
};

// Schema for creating a Plan
const createPlanSchema = Joi.object({
  name: globalPlanSchema.name,
  description: globalPlanSchema.description,
  numberOfQa: globalPlanSchema.numberOfQa,
  numberOfDays: globalPlanSchema.numberOfDays,
  isActive: globalPlanSchema.isActive,
  features: globalPlanSchema.features,
  price: globalPlanSchema.price,
});

// Schema for updating a Plan: at least one field must be present
const updatePlanSchema = Joi.object({
  name: globalPlanSchema.name.optional(),
  description: globalPlanSchema.description.optional(),
  numberOfDays: globalPlanSchema.numberOfQa.optional(),
  numberOfQa: globalPlanSchema.numberOfQa.optional(),
  isActive: globalPlanSchema.isActive.optional(),
  price: globalPlanSchema.price.optional(),
  features: globalPlanSchema.features.optional(),
  accessModules: globalPlanSchema.accessModules.optional(),
})
  .or("name", "description", "numberOfQa", "isActive")
  .messages({
    "object.missing":
      "At least one field (name, description, numberOfQa, isActive) must be provided for update",
  });

const updatePlanStatusSchema = Joi.object({
  isActive: globalPlanSchema.isActive.required(),
});

export { createPlanSchema, updatePlanSchema, updatePlanStatusSchema };
