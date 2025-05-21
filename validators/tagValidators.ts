import Joi from "joi";

export const globalTagValidationSchema = {
  slug: Joi.string()
    .trim()
    .max(25)
    .pattern(/^[^\s]+$/)
    .optional()
    .messages({
      "string.base": "Slug must be a string",
      "string.empty": "Slug is required",
      "string.max": "Slug must be at most 25 characters",
      "string.pattern.base": "Slug must not contain spaces",
      "any.required": "Slug is required",
    }),

  value: Joi.string()
    .trim()
    .max(100)
    .pattern(/^[^\s]+$/)
    .required()
    .messages({
      "string.base": "Value must be a string",
      "string.empty": "Value is required",
      "string.max": "Value must be at most 100 characters",
      "string.pattern.base": "Value must not contain spaces",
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
