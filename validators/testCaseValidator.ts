import Joi from "joi";

const createTestCaseSchema = Joi.object()
  .keys({
    projectId: Joi.number().required().min(1),
    moduleId: Joi.number().required().min(1),
    description: Joi.optional(),
    notes: Joi.optional(),
    expectedOutcome: Joi.optional(),
    isActive: Joi.boolean().allow(true, false),
    isCompleted: Joi.boolean().allow(true, false).optional(),
    statusPriorityId: Joi.number().required(),
    steps: Joi.number().required().min(1),
    tagsId: Joi.number().required(),
    title: Joi.string().required(),
  })
  .required()
  .min(1);

export { createTestCaseSchema };
