import Joi from "joi";

export const globalTagValidationSchema = {
  slug: Joi.string().max(25).required().messages({
    "string.base": "Slug must be a string",
    "string.empty": "Slug is required",
    "string.max": "Slug must be at most 25 characters",
    "any.required": "Slug is required",
  }),

  value: Joi.string().max(100).required().messages({
    "string.base": "Value must be a string",
    "string.empty": "Value is required",
    "string.max": "Value must be at most 100 characters",
    "any.required": "Value is required",
  }),

  isActive: Joi.boolean().optional().messages({
    "boolean.base": "isActive must be true or false",
  }),

  deletedAt: Joi.date().allow(null).optional().messages({
    "date.base": "deletedAt must be a valid date",
  }),
};

export const createTagSchema = Joi.object({
  slug: globalTagValidationSchema.slug,
  value: globalTagValidationSchema.value,
  isActive: globalTagValidationSchema.isActive.optional(), 
});

export const updateTagSchema = Joi.object({
  slug: globalTagValidationSchema.slug.optional(),
  value: globalTagValidationSchema.value.optional(),
  isActive: globalTagValidationSchema.isActive.optional(),
  deletedAt: globalTagValidationSchema.deletedAt.optional(),
})
  .min(1)
  .messages({
    "object.min": "At least one field must be provided for update",
  });
