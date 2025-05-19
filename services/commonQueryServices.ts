import models from "../models";

export const findCollection = async (projectId, name, userId) => {
    return await models.Collections.findOne({
        where: {
            name,
            createdBy: userId,
            projectId: +projectId,
            deletedAt: null
        },
    });
}

export const findProject = async (projectId, userId) => {
    return await models.Projects.findOne({
        where: {
            id: +projectId,
            createdBy: userId,
            deletedAt: null,
        },
    });
}