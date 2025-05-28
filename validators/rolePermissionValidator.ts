import Joi from "joi";

const globalRolePermission = {
  roleId: Joi.number().integer().positive().required().messages({
    "number.base": "roleId must be a number",
    "number.integer": "roleId must be an integer",
    "number.positive": "roleId must be positive",
    "any.required": "roleId is required",
  }),
  permissionIds: Joi.alternatives().try(
    Joi.number().integer().positive(),
    Joi.array().items(
      Joi.number().integer().positive().messages({
        "number.base": "Each permissionIds must be a number",
        "number.integer": "Each permissionIds must be an integer",
        "number.positive": "Each permissionIds must be positive"
      })
    )
  ).required().messages({
    "alternatives.types": "permissionIds must be a number or an array of numbers",
    "any.required": "permissionIds is required"
  }),

  isActive: Joi.boolean().optional().messages({
    "boolean.base": "isActive must be a boolean",
  }),
};

const singleAssignSchema = Joi.object({
  roleId: globalRolePermission.roleId,
  permissionIds: globalRolePermission.permissionIds,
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
