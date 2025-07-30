import {
  registerUserSchema,
  loginUserSchema,
  updateUserSchema,
  forgotPasswordSchema,
  changePasswordSchema,
  connectedToJiraSchema,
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
import {
  createPlanSchema,
  updatePlanSchema,
  updatePlanStatusSchema,
} from "./planValidators";
import {
  createPermissionSchema,
  updatePermissionSchema,
} from "./permissionValidators";
import {
  assignRolePermissionSchema,
  updateRolePermissionSchema,
} from "./rolePermissionValidator";
import { createRoleSchema, updateRoleSchema } from "./roleValidators";

import {
  createTestCaseSchema,
  updateTestCaseSchema,
  generateTestCaseSchema,
  saveGeneratedTestCaseSchema,
  acceptanceTestCaseSchema,
  generateUITestCaseSchema,
} from "./testCaseValidator";

import { createTagSchema, updateTagSchema } from "./tagValidators";

import {
  createDefectSchema,
  updateDefectSchema,
} from "../validators/defectManagementValidator";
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
  createPermissionSchema,
  updatePermissionSchema,
  assignRolePermissionSchema,
  updateRolePermissionSchema,
  createRoleSchema,
  updateRoleSchema,
  updatePlanStatusSchema,
  createTestCaseSchema,
  updateTestCaseSchema,
  createTagSchema,
  updateTagSchema,
  generateTestCaseSchema,
  saveGeneratedTestCaseSchema,
  acceptanceTestCaseSchema,
  connectedToJiraSchema,
  generateUITestCaseSchema,
  createDefectSchema,
  updateDefectSchema,
};
