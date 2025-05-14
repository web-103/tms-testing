import Joi from "joi";

const createTestCaseSchema = Joi.object()
  .keys({
    // projectId: Joi.number().required().min(1),
    // moduleId: Joi.number().required().min(1),
    description: Joi.optional(),
    notes: Joi.optional(),
    expectedOutcome: Joi.optional(),
    actualResult: Joi.optional(),
    // testCaseIdentifier: Joi.optional(),
    testSuiteId: Joi.number().required().min(1),
    isActive: Joi.boolean().allow(true, false),
    isCompleted: Joi.boolean().allow(true, false).optional(),
    statusPriorityId: Joi.number().required(),
    // steps: Joi.number().optional().min(1),
    tagsId: Joi.number().required(),
    title: Joi.string().required(),
  })
  .required()
  .min(1);

const updateTestCaseSchema = Joi.object()
  .keys({
    // projectId: Joi.number().min(1).optional(),
    // moduleId: Joi.number().min(1).optional(),
    testSuiteId: Joi.number().optional(),
    description: Joi.optional(),
    notes: Joi.optional(),
    expectedOutcome: Joi.optional(),
    actualResult: Joi.optional(),
    // testCaseIdentifier: Joi.optional(),
    isActive: Joi.boolean().allow(true, false).optional(),
    isCompleted: Joi.boolean().allow(true, false).optional(),
    statusPriorityId: Joi.number().optional(),
    // steps: Joi.number().min(1).optional(),
    tagsId: Joi.number().optional(),
    title: Joi.string().optional(),
  })
  .required()
  .min(1);

export { createTestCaseSchema, updateTestCaseSchema };
