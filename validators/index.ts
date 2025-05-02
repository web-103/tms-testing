import {
  registerUserSchema,
  loginUserSchema,
  updateUserSchema,
  forgotPasswordSchema,
  changePasswordSchema,
} from "./authValidators";

import {
  createProjectSchema,
  updateProjectSchema,
  getProjectByIdSchema,
} from "./projectValidators";

/**
 * Exporting All the Validation Schemas
 */
export {
  registerUserSchema,
  loginUserSchema,
  updateUserSchema,
  forgotPasswordSchema,
  changePasswordSchema,
  createProjectSchema,
  updateProjectSchema,
  getProjectByIdSchema,
};
