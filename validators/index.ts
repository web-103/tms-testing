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

import {
  createModuleSchema,
  updateModuleSchema,
  getModuleByIdSchema,
} from "./moduleValidators";

import {
  createTestSuitsSchema,
  updateTestSuitsSchema,
  getTestSuitsByIdSchema,
} from "./testSuitsValidator";
import { createPlanSchema, updatePlanSchema } from "./planValidators";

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
  createModuleSchema,
  updateModuleSchema,
  getModuleByIdSchema,
  createTestSuitsSchema,
  updateTestSuitsSchema,
  getTestSuitsByIdSchema,
  createPlanSchema,
  updatePlanSchema,
};
