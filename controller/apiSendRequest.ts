import { Request, Response } from 'express';
import models from '../models';
import { ApiRequestAttributes } from '../interfaces/apiRequest';
import { handleError, handleSuccess } from '../utils/responseHandler';
import { _statuscode, CONSTANT } from '../utils/constant';
import axios from 'axios';

export const createApiRequest = async (
    req: Request<{}, {}, ApiRequestAttributes>,
    res: Response
) => {
    try {
        const {
            name,
            method,
            url,
            headers,
            body,
            collectionId
        } = req.body;
        const userId = req.user.id;

        // Check if collection exists
        const collection = await models.Collections.findOne({
            where: {
                id: collectionId,
                deletedAt: null
            }
        });

        if (!collection) {
            return handleError(
                res,
                'Collection not found',
                req.body,
                {},
                _statuscode.BAD_REQUEST,
                'Invalid Collection ID'
            );
        }
        await models.ApiRequest.create({
            name,
            method,
            url,
            headers,
            body,
            collectionId,
            createdBy: userId
        });
        // Create API Request
        try {
            const axiosResponse = await axios({
                method: method.toLowerCase(),  // axios expects lowercase method
                url,
                headers,
                data: body,
            });
            return handleSuccess(
                res,
                axiosResponse.data.message,
                axiosResponse.data,
                {},
                axiosResponse.status,
                ''
            );
        } catch (err: any) {
            return handleError(
                res,
                err.response.data.response,
                err.response.data.response,
                "",
                err.response.data.status,
                ''
            );
        }
    } catch (err: any) {
        console.error('Error creating API request:', err);
        return handleError(
            res,
            `${CONSTANT.INTERNAL_SERVER_ERROR} - Create API Request`,
            req.body,
            {},
            _statuscode.ERROR,
            'Create API Request'
        );
    }
};
