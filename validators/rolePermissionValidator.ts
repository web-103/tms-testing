import Joi from "joi";

const globalRolePermission = {
  roleId: Joi.number().integer().positive().required().messages({
    "number.base": "roleId must be a number",
    "number.integer": "roleId must be an integer",
    "number.positive": "roleId must be positive",
    "any.required": "roleId is required",
  }),
  permissionId: Joi.number().integer().positive().required().messages({
    "number.base": "permissionId must be a number",
    "number.integer": "permissionId must be an integer",
    "number.positive": "permissionId must be positive",
    "any.required": "permissionId is required",
  }),
  isActive: Joi.boolean().optional().messages({
    "boolean.base": "isActive must be a boolean",
  }),
};

const singleAssignSchema = Joi.object({
  roleId: globalRolePermission.roleId,
  permissionId: globalRolePermission.permissionId,
  isActive: globalRolePermission.isActive,
});

const assignRolePermissionSchema = Joi.alternatives(
  singleAssignSchema,
  Joi.array().items(singleAssignSchema).min(1).messages({
    "array.min": "At least one assignment must be provided",
  })
);

const updateRolePermissionSchema = Joi.object({
  isActive: globalRolePermission.isActive.required(),
});

export {
  assignRolePermissionSchema,
  updateRolePermissionSchema,
};
