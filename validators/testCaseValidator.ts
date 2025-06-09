import Joi from "joi";
import tags from "models/tags";

export const globalTestCaseValidationSchema = {
  acceptance_criteria: Joi.string().required().messages({
    "string.base": "Acceptance criteria must be a string",
    "string.empty": "Acceptance criteria is required",
    "any.required": "Acceptance criteria is required",
  }),

  project_context: Joi.object({
    moduleId: Joi.string().required().messages({
      "string.base": "Module ID must be a string",
      "string.empty": "Module ID is required",
      "any.required": "Module ID is required",
    }),
  })
    .required()
    .messages({
      "object.base": "Project context must be an object",
      "any.required": "Project context is required",
    }),

  tags: Joi.string().optional(),

  language: Joi.string().required().messages({
    "string.base": "Language must be a string",
    "string.empty": "Language is required",
    "any.required": "Language is required",
  }),
};

const createTestCaseSchema = Joi.object()
  .keys({
    // projectId: Joi.number().required().min(1),
    moduleId: Joi.number().required().min(1),
    description: Joi.optional(),
    notes: Joi.optional(),
    expectedOutcome: Joi.optional(),
    status: Joi.string().optional(),
    // testCaseIdentifier: Joi.optional(),
    isActive: Joi.boolean().allow(true, false),
    isCompleted: Joi.boolean().allow(true, false).optional(),
    statusPriorityId: Joi.number().required(),
    // steps: Joi.number().optional().min(1),
    tagsId: Joi.string().optional().allow(null),
    title: Joi.string().required(),
    attachments: Joi.optional(),
  })
  .required()
  .min(1);

const updateTestCaseSchema = Joi.object()
  .keys({
    // projectId: Joi.number().min(1).optional(),
    moduleId: Joi.number().min(1).optional(),
    description: Joi.optional(),
    notes: Joi.optional(),
    expectedOutcome: Joi.optional(),
    actualResult: Joi.optional(),
    // testCaseIdentifier: Joi.optional(),
    isActive: Joi.boolean().allow(true, false).optional(),
    isCompleted: Joi.boolean().allow(true, false).optional(),
    statusPriorityId: Joi.number().optional(),
    // steps: Joi.number().min(1).optional(),
    tagsId: Joi.string().optional().allow(null),
    title: Joi.string().optional(),
    status: Joi.string().optional(),
    attachments: Joi.optional(),
    testCaseResult: Joi.optional(),
  })
  .required()
  .min(1);

const generateTestCaseSchema = Joi.object({
  acceptance_criteria: globalTestCaseValidationSchema.acceptance_criteria,
  project_context: globalTestCaseValidationSchema.project_context,
  tags: globalTestCaseValidationSchema.tags,
  language: globalTestCaseValidationSchema.language,
  bdd:Joi.object().optional().allow(null),
});

const acceptanceTestCaseSchema = Joi.object({
  input: Joi.string().required().messages({
    "string.base": "input must be a string",
    "string.empty": "input is required",
    "any.required": "input is required",
  }),
});

const saveGeneratedTestCaseSchema = Joi.object({
  title: Joi.string().required().messages({
    "string.base": "Title must be a string",
    "string.empty": "Title is required",
    "any.required": "Title is required",
  }),

  description: Joi.string().optional().allow("").messages({
    "string.base": "Description must be a string",
  }),

  isCompleted: Joi.boolean().messages({
    "boolean.base": "isCompleted must be a boolean value",
    "any.required": "isCompleted is required",
  }),

  statusPriorityId: Joi.number().required().messages({
    "number.base": "Status Priority ID must be a number",
    "any.required": "Status Priority ID is required",
  }),

  testCaseResult: Joi.string().required().messages({
    "string.base": "Test Case Result must be a string",
    "string.empty": "Test Case Result is required",
    "any.required": "Test Case Result is required",
  }),

  testCodeResult: Joi.string().required().messages({
    "string.base": "Test Code Result must be a string",
    "string.empty": "Test Code Result is required",
    "any.required": "Test Code Result is required",
  }),

  tagsId: Joi.string().optional().allow(""),
  moduleId: Joi.string().optional().allow(""),
});

export {
  createTestCaseSchema,
  updateTestCaseSchema,
  generateTestCaseSchema,
  saveGeneratedTestCaseSchema,
  acceptanceTestCaseSchema,
};
