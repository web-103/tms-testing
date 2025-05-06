import Joi from "joi";

const globalRole = {
  name: Joi.string().trim().min(3).max(100).required().messages({
    "string.base": "Role name must be text",
    "string.empty": "Role name is required",
    "string.min": "Role name should be at least 3 characters",
    "string.max": "Role name should be at most 100 characters",
    "any.required": "Role name is required",
  }),
  description: Joi.string().trim().max(500).optional().allow("").messages({
    "string.base": "Description must be text",
    "string.max": "Description should be at most 500 characters",
  }),
  isActive: Joi.boolean().optional().messages({
    "boolean.base": "isActive must be a boolean",
  }),
};

const createRoleSchema = Joi.object({
  name: globalRole.name,
  description: globalRole.description,
});

const updateRoleSchema = Joi.object({
  name: globalRole.name.optional(),
  description: globalRole.description.optional(),
  isActive: globalRole.isActive.optional(),
})
  .or("name", "description", "isActive")
  .messages({
    "object.missing":
      "At least one field (name, description, isActive) must be provided for update",
  });

export { createRoleSchema, updateRoleSchema };
