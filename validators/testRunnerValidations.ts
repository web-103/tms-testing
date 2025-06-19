import Joi from "joi";
export const globalValidationSchema = {
    name: Joi.string().trim().min(3).max(100).required().messages({
        "string.base": " Test Suite name must be a text",
        "string.empty": " Test Suite name is required",
        "string.min": " Test Suite name should be at least 3 character",
        "string.max": " Test Suite name should be at most 100 characters",
        "any.required": " Test Suite name is required",
    }),
    projectId: Joi.number().integer().positive().required().messages({
        "number.base": "projectId must be a number",
        "number.integer": "projectId must be an integer",
        "number.positive": "projectId must be positive",
        "any.required": "projectId is required",
    }),
    clientId: Joi.number().integer().positive().required().messages({
        "number.base": "clientId must be a number",
        "number.integer": "clientId must be an integer",
        "number.positive": "clientId must be positive",
        "any.required": "clientId is required",
    }),
    testRunnerId: Joi.number().integer().positive().required().messages({
        "number.base": "testRunnerId must be a number",
        "number.integer": "testRunnerId must be an integer",
        "number.positive": "testRunnerId must be positive",
        "any.required": "testRunnerId is required",
    }),
    testCaseId: Joi.alternatives().try(
        Joi.number().integer().positive(),
        Joi.array().items(
            Joi.number().integer().positive().messages({
                "number.base": "Each testCaseId must be a number",
                "number.integer": "Each testCaseId must be an integer",
                "number.positive": "Each testCaseId must be positive"
            })
        )
    ).required().messages({
        "alternatives.types": "testCaseId must be a number or an array of numbers",
        "any.required": "testCaseId is required"
    }),

}
const createTestRunnerSchema = Joi.object({
    name: globalValidationSchema.name,
    projectId: globalValidationSchema.projectId,
    testCaseIds: globalValidationSchema.testCaseId,
    jiraTickets: Joi.array().optional()
});

const createTestRunnerTestCasesSchema = Joi.object({
    testRunnerId: globalValidationSchema.testRunnerId,
    testCaseId: globalValidationSchema.testCaseId
});

const createTestRunnerTestCasesHistorySchema = Joi.object({
  testRunnerId: globalValidationSchema.testRunnerId,
  testRunnerTestCaseId: globalValidationSchema.testRunnerId,
  testCaseId: globalValidationSchema.testCaseId,
  comment: Joi.string().allow(null, "").optional().messages({
    "string.base": "Comment must be a text",
    "string.max": "Comment should be at most 1000 characters",
  }),
  attachments: Joi.optional(),
  isSave: Joi.boolean().optional().messages({
    "any.required": "isSave is required",
  }),
  existingUrls: Joi.alternatives()
    .try(
      Joi.string().messages({
        "string.base": "Existing URL must be a string",
      }),
      Joi.array()
        .items(
          Joi.string().messages({
            "string.base": "Each URL must be a string",
          })
        )
        .messages({
          "array.base": "Existing URLs must be an array of strings",
        })
    )
    .optional(),
});

const createTestRunnerResultSchema = Joi.object({
    testRunnerId: globalValidationSchema.testRunnerId,
    timeZone: Joi.string().optional()
});

const updateCollectionSchema = Joi.object({
    name: globalValidationSchema.name,
});

const createApiRequestSchema = Joi.object({
    name: Joi.string().trim().optional().min(3).max(1000).messages({
        "string.base": "Name must be a text",
        "string.empty": "Name is required",
        "string.min": "Name should be at least 3 character",
        "string.max": "Name should be at most 1000 characters",
        "any.required": "Name is required",
    }),
    method: Joi.string()
        .valid("GET", "POST", "PUT", "DELETE", "PATCH")
        .required()
        .messages({
            "any.required": "HTTP method is required",
            "any.only": "Method must be one of GET, POST, PUT, DELETE, PATCH",
        }),
    url: Joi.string()
        .uri({ allowRelative: false })
        .required()
        .messages({
            "string.base": "URL must be a text",
            "string.uri": "Must be a valid absolute URL",
            "any.required": "URL is required",
        }),
    headers: Joi.object().unknown(true).optional().messages({
        "object.base": "Headers must be an object",
    }),
    body: Joi.alternatives()
        .try(Joi.object(), Joi.string().allow("").optional())
        .optional()
        .messages({
            "alternatives.types": "Body must be a JSON object or string",
        }),
    queryParams: Joi.object().unknown(true).optional().messages({
        "object.base": "Query parameters must be an object"
    }),

    collectionId: Joi.number().integer().positive().required().messages({
        "number.base": "collectionId must be a number",
        "number.integer": "collectionId must be an integer",
        "number.positive": "collectionId must be positive",
        "any.required": "collectionId is required",
    }),

});

const updateApiRequestSchema = Joi.object({
    isSave: Joi.boolean()
        .optional()
        .messages({
            "any.required": "isSave is required",
        }),
    responseBody: Joi.alternatives()
        .try(Joi.object(), Joi.string().allow("").optional())
        .optional()
        .messages({
            "alternatives.types": "Response body must be a JSON object or string",
        }),
    responseStatus: Joi.number().integer().positive().optional().messages({
        "number.base": "responseStatus must be a number",
        "number.integer": "responseStatus must be an integer",
        "number.positive": "responseStatus must be positive",
        "any.required": "responseStatus is required",
    }),
    responseTime: Joi.number().integer().positive().optional().messages({
        "number.base": "responseTime must be a number",
        "number.integer": "responseTime must be an integer",
        "number.positive": "responseTime must be positive",
        "any.required": "responseTime is required",
    }),
    responseSize: Joi.number().integer().positive().optional().messages({
        "number.base": "responseSize must be a number",
        "number.integer": "responseSize must be an integer",
        "number.positive": "responseSize must be positive",
        "any.required": "responseSize is required",
    }),
    name: Joi.string().trim().optional().min(3).max(1000).messages({
        "string.base": "Name must be a text",
        "string.empty": "Name is required",
        "string.min": "Name should be at least 3 character",
        "string.max": "Name should be at most 1000 characters",
        "any.required": "Name is required",
    }),
});

export { createTestRunnerSchema, updateCollectionSchema, createApiRequestSchema, updateApiRequestSchema, createTestRunnerTestCasesSchema, createTestRunnerResultSchema, createTestRunnerTestCasesHistorySchema };