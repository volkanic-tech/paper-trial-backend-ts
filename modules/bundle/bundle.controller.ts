import { Response } from 'express';
import { AuthenticatedAdminRequest } from '../../types';
import { handleError } from '../../utils/error-handler';
import { createBundleSchema, listBundlesQuerySchema, updateBundleSchema } from './bundle.schema';
import { BundleService } from './bundle.service';

export class BundleController {
    constructor(private readonly bundleService: BundleService) { }

    create = async (req: AuthenticatedAdminRequest, res: Response) => {
        try {
            const input = createBundleSchema.parse(req.body);
            const bundle = await this.bundleService.createBundle(input);

            res.status(201).json({
                message: 'Bundle created successfully',
                data: { bundle }
            });
        } catch (error) {
            handleError(error, res, 'Bundle creation error:');
        }
    };

    update = async (req: AuthenticatedAdminRequest, res: Response) => {
        try {
            const input = updateBundleSchema.parse(req.body);
            const bundle = await this.bundleService.updateBundle(Number(req.params.bundleId), input);

            res.json({
                message: 'Bundle updated successfully',
                data: { bundle }
            });
        } catch (error) {
            handleError(error, res, 'Bundle update error:');
        }
    };

    list = async (req: AuthenticatedAdminRequest, res: Response) => {
        try {
            const input = listBundlesQuerySchema.parse(req.query);
            const data = await this.bundleService.listBundles(input);

            res.json({
                message: 'Bundles retrieved successfully',
                data
            });
        } catch (error) {
            handleError(error, res, 'Get bundles error:');
        }
    };

    getById = async (req: AuthenticatedAdminRequest, res: Response) => {
        try {
            const bundle = await this.bundleService.getBundle(Number(req.params.bundleId));

            res.json({
                message: 'Bundle retrieved successfully',
                data: { bundle }
            });
        } catch (error) {
            handleError(error, res, 'Get bundle error:');
        }
    };

    remove = async (req: AuthenticatedAdminRequest, res: Response) => {
        try {
            await this.bundleService.deleteBundle(Number(req.params.bundleId));

            res.json({ message: 'Bundle deleted successfully' });
        } catch (error) {
            handleError(error, res, 'Bundle deletion error:');
        }
    };
}
