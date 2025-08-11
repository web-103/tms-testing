import Joi from "joi";

export const globalTagValidationSchema = {
  planId: Joi.number()
    .required()
    .messages({
      "string.base": "planId must be a number",
      "string.empty": "planId is required",
      "string.pattern.base": "planId must not contain spaces",
      "any.required": "planId is required",
    }),
  successUrl: Joi.string()
    .required()
    .messages({
      "string.base": "successUrl must be a string",
      "string.empty": "successUrl is required",
    }),
  cancelUrl: Joi.string()
    .required()
    .messages({
      "string.base": "cancelUrl must be a string",
      "string.empty": "cancelUrl is required",
    }),
};

export const createSessionSchema = Joi.object({
  planId: globalTagValidationSchema.planId,
  successUrl: globalTagValidationSchema.successUrl,
  cancelUrl: globalTagValidationSchema.cancelUrl,
})
  .min(1)
  .messages({
    "object.min": "At least one field must be provided for update",
  });
