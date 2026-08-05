import express from 'express';
import adminAuthMiddleware from '../../middlewares/auth.middleware';
import { BundleController } from './bundle.controller';
import { BundleRepository } from './bundle.repository';
import { BundleService } from './bundle.service';

const router = express.Router();

const bundleController = new BundleController(
    new BundleService(
        new BundleRepository()
    )
);

router.route('/')
    .post(adminAuthMiddleware('admin'), bundleController.create)
    .get(adminAuthMiddleware('moderator'), bundleController.list);

router.route('/:bundleId')
    .get(adminAuthMiddleware('moderator'), bundleController.getById)
    .patch(adminAuthMiddleware('admin'), bundleController.update)
    .delete(adminAuthMiddleware('admin'), bundleController.remove);

export default router;
