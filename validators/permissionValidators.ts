import Joi from "joi";

const globalPermission = {
  name: Joi.string().trim().min(3).max(100).required().messages({
    "string.base": "Permission name must be text",
    "string.empty": "Permission name is required",
    "string.min": "Permission name should be at least 3 characters",
    "string.max": "Permission name should be at most 100 characters",
    "any.required": "Permission name is required",
  }),
  key: Joi.string().trim().min(3).max(100).required().messages({
    "string.base": "Permission key must be text",
    "string.empty": "Permission key is required",
    "string.min": "Permission key should be at least 3 characters",
    "string.max": "Permission key should be at most 100 characters",
    "any.required": "Permission key is required",
  }),
  description: Joi.string().trim().max(500).optional().allow("").messages({
    "string.base": "Description must be text",
    "string.max": "Description should be at most 500 characters",
  }),
  method: Joi.string().trim().max(10).optional().allow(null).messages({
    "string.base": "Method must be text",
    "string.max": "Method should be at most 10 characters",
  }),
  isActive: Joi.boolean().optional().messages({
    "boolean.base": "isActive must be a boolean",
  }),
};

const createPermissionSchema = Joi.object({
  displayName: Joi.string().required(),
  mainModule: Joi.string().required(),
  moduleName: Joi.string().required(),
  routeName: Joi.string().required(),
  subModuleName: Joi.string().required(),
});

const updatePermissionSchema = Joi.object({
  name: globalPermission.name.optional(),
  key: globalPermission.key.optional(),
  description: globalPermission.description.optional(),
  method: globalPermission.method.optional(),
  isActive: globalPermission.isActive.optional(),
})
  .or("name", "key", "description", "method", "isActive")
  .messages({
    "object.missing":
      "At least one field (name, key, description, method, isActive) must be provided for update",
  });

export { createPermissionSchema, updatePermissionSchema };
