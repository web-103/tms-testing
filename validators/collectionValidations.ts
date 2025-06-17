import Joi from "joi";
export const globalValidationSchema = {
    name: Joi.string().trim().min(3).max(100).required().messages({
        "string.base": "Collection name must be a text",
        "string.empty": "Collection name is required",
        "string.min": "Collection name should be at least 3 character",
        "string.max": "Project name should be at most 100 characters",
        "any.required": "Collection name is required",
    }),
    projectId: Joi.number().integer().positive().required().messages({
        "number.base": "projectId must be a number",
        "number.integer": "projectId must be an integer",
        "number.positive": "projectId must be positive",
        "any.required": "projectId is required",
    }),
    keyValues: Joi.array()
        .items(
            Joi.object({
                key: Joi.string().trim().min(1).required(),
                value: Joi.any().required(),
                isCheck: Joi.boolean().required()
            })
        )
        .min(0)
        .optional()
        .messages({
            'array.base': 'key_values must be an array of objects',
            'object.base': 'Each key_values item must be an object',
            'string.base': 'Key must be a string',
            'string.min': 'Key must be at least 1 character',
            'any.required': 'Key and value are required in key_values'
        })
}
const createCollectionSchema = Joi.object({
    name: globalValidationSchema.name,
    projectId: globalValidationSchema.projectId
});

const createCollectionEnvironmentSchema = Joi.object({
    name: globalValidationSchema.name,
    projectId: globalValidationSchema.projectId,
    keyValues: globalValidationSchema.keyValues
});

const updateCollectionSchema = Joi.object({
    name: globalValidationSchema.name,
    projectId: globalValidationSchema.projectId,
});

const createApiRequestSchema = Joi.object({
    name: Joi.string().trim().optional().min(3).max(100).messages({
        "string.base": "Name must be a text",
        "string.empty": "Name is required",
        "string.min": "Name should be at least 3 character",
        "string.max": "Name should be at most 100 characters",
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
    name: Joi.string().trim().optional().min(3).max(100).messages({
        "string.base": "Name must be a text",
        "string.empty": "Name is required",
        "string.min": "Name should be at least 3 character",
        "string.max": "Name should be at most 100 characters",
        "any.required": "Name is required",
    }),
    method: Joi.string()
        .valid("GET", "POST", "PUT", "DELETE", "PATCH")
        .optional()
        .messages({
            "any.required": "HTTP method is required",
            "any.only": "Method must be one of GET, POST, PUT, DELETE, PATCH",
        }),
    url: Joi.string()
        .uri({ allowRelative: false })
        .optional()
        .messages({
            "string.base": "URL must be a text",
            "string.uri": "Must be a valid absolute URL",
            "any.required": "URL is required",
        }),
    headers: Joi.alternatives()
        .try(
            Joi.object().unknown(true),
            Joi.string()
        )
        .optional()
        .messages({
            "alternatives.match": "Headers must be either an object or a string",
            "object.base": "Headers must be an object",
            "string.base": "Headers must be a string"
        }),
    body: Joi.alternatives()
        .try(Joi.object(), Joi.string().allow("").optional())
        .optional()
        .messages({
            "alternatives.types": "Body must be a JSON object or string",
        }),
    script: Joi.alternatives()
        .try(Joi.object(), Joi.string().allow("").optional())
        .optional()
        .messages({
            "alternatives.types": "Script must be a JSON object or string",
        }),
    queryParams: Joi.object().unknown(true).optional().messages({
        "object.base": "Query parameters must be an object"
    }),
});

export { createCollectionSchema, updateCollectionSchema, createApiRequestSchema, updateApiRequestSchema, createCollectionEnvironmentSchema };