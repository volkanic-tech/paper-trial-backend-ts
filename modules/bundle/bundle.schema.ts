import { z } from 'zod';
import { listQuerySchema } from '../common/commonSchema';

const imageSchema = z.object({
    url: z.string().url('Invalid image URL'),
    altText: z.string().optional(),
    isPrimary: z.boolean().optional().default(false)
});

const bundleItemSchema = z.object({
    productId: z.number().int().positive('Product ID must be a positive integer'),
    isFixed: z.boolean().default(false),
    fixedQuantity: z.number().int().positive().optional(),
    minQuantity: z.number().int().positive().optional(),
    maxQuantity: z.number().int().positive().optional(),
    defaultQuantity: z.number().int().positive('Default quantity must be a positive integer')
}).superRefine((item, ctx) => {
    if (item.isFixed) {
        if (item.fixedQuantity === undefined) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'fixedQuantity is required when isFixed is true',
                path: ['fixedQuantity']
            });
        }
        return;
    }

    if (item.minQuantity === undefined || item.maxQuantity === undefined) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'minQuantity and maxQuantity are required when isFixed is false',
            path: ['minQuantity']
        });
        return;
    }

    if (item.minQuantity > item.maxQuantity) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'minQuantity cannot be greater than maxQuantity',
            path: ['minQuantity']
        });
    }

    if (item.defaultQuantity < item.minQuantity || item.defaultQuantity > item.maxQuantity) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'defaultQuantity must be between minQuantity and maxQuantity',
            path: ['defaultQuantity']
        });
    }
});

const discountRefine = (data: { discountType?: string | null; discountValue?: number | null }, ctx: z.RefinementCtx) => {
    if (data.discountType && (data.discountValue === undefined || data.discountValue === null)) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'discountValue is required when discountType is set',
            path: ['discountValue']
        });
    }

    if (data.discountType === 'PERCENTAGE' && data.discountValue && data.discountValue > 100) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Percentage discount cannot exceed 100',
            path: ['discountValue']
        });
    }
};

export const createBundleSchema = z.object({
    name: z.string().min(1, 'Bundle name is required'),
    description: z.string().optional(),
    discountType: z.enum(['PERCENTAGE', 'FLAT']).optional(),
    discountValue: z.number().nonnegative().optional(),
    isActive: z.boolean().optional().default(true),
    items: z.array(bundleItemSchema).min(1, 'A bundle must contain at least one product'),
    images: z.array(imageSchema).min(1, 'At least one bundle image is required')
}).superRefine(discountRefine);

export const updateBundleSchema = z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    discountType: z.enum(['PERCENTAGE', 'FLAT']).nullable().optional(),
    discountValue: z.number().nonnegative().nullable().optional(),
    isActive: z.boolean().optional(),
    items: z.array(bundleItemSchema).min(1).optional(),
    images: z.array(imageSchema).min(1).optional()
}).superRefine(discountRefine);

export const listBundlesQuerySchema = listQuerySchema.extend({
    isActive: z.enum(['true', 'false']).optional()
});

export type BundleItemInput = z.infer<typeof bundleItemSchema>;
export type BundleImageInput = z.infer<typeof imageSchema>;
export type CreateBundleInput = z.infer<typeof createBundleSchema>;
export type UpdateBundleInput = z.infer<typeof updateBundleSchema>;
export type ListBundlesQueryInput = z.infer<typeof listBundlesQuerySchema>;
