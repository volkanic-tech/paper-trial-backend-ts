import { Prisma } from '../../generated/prisma/client';
import { BadRequestError, NotFoundError } from '../common/error';
import { PaginationOptions } from '../common/pagination';
import { BundleRepository } from './bundle.repository';
import {
    BundleImageInput,
    BundleItemInput,
    CreateBundleInput,
    ListBundlesQueryInput,
    UpdateBundleInput
} from './bundle.schema';

export class BundleService {
    constructor(private readonly bundles: BundleRepository) { }

    async createBundle(input: CreateBundleInput) {
        await this.assertValidItems(input.items);

        const images = this.ensurePrimaryImage(input.images);

        return this.bundles.create({
            name: input.name,
            description: input.description,
            discountType: input.discountType,
            discountValue: input.discountValue,
            isActive: input.isActive,
            items: {
                create: input.items.map(item => this.mapItemData(item))
            },
            images: {
                create: images
            }
        });
    }

    async updateBundle(bundleId: number, input: UpdateBundleInput) {
        this.validateBundleId(bundleId);

        const existingBundle = await this.bundles.findById(bundleId);

        if (!existingBundle) {
            throw new NotFoundError('Bundle not found');
        }

        if (input.items) {
            await this.assertValidItems(input.items);
        }

        const updateData: Prisma.BundleUpdateInput = {};

        if (input.name !== undefined) updateData.name = input.name;
        if (input.description !== undefined) updateData.description = input.description;
        if (input.discountType !== undefined) updateData.discountType = input.discountType;
        if (input.discountValue !== undefined) updateData.discountValue = input.discountValue;
        if (input.isActive !== undefined) updateData.isActive = input.isActive;

        if (input.items) {
            updateData.items = {
                deleteMany: {},
                create: input.items.map(item => this.mapItemData(item))
            };
        }

        if (input.images) {
            updateData.images = {
                deleteMany: {},
                create: this.ensurePrimaryImage(input.images)
            };
        }

        return this.bundles.update(bundleId, updateData);
    }

    async listBundles(input: ListBundlesQueryInput) {
        const skip = (input.page - 1) * input.limit;
        const where = this.buildBundleWhere(input);
        const orderBy = { [input.sortBy]: input.sortOrder } as Prisma.BundleOrderByWithRelationInput;

        const totalCount = await this.bundles.count(where);
        const bundles = await this.bundles.findMany(where, skip, input.limit, orderBy);
        const totalPages = Math.ceil(totalCount / input.limit);

        return {
            bundles: bundles.map(bundle => this.withComputedPrice(bundle)),
            pagination: {
                currentPage: input.page,
                totalPages,
                totalCount,
                limit: input.limit,
                hasNextPage: input.page < totalPages,
                hasPreviousPage: input.page > 1
            } as PaginationOptions
        };
    }

    async getBundle(bundleId: number) {
        this.validateBundleId(bundleId);

        const bundle = await this.bundles.findById(bundleId);

        if (!bundle) {
            throw new NotFoundError('Bundle not found');
        }

        return this.withComputedPrice(bundle);
    }

    async deleteBundle(bundleId: number) {
        this.validateBundleId(bundleId);

        const bundle = await this.bundles.findById(bundleId);

        if (!bundle) {
            throw new NotFoundError('Bundle not found');
        }

        await this.bundles.delete(bundleId);
    }

    private async assertValidItems(items: BundleItemInput[]) {
        const productIds = items.map(item => item.productId);
        const uniqueProductIds = new Set(productIds);

        if (uniqueProductIds.size !== productIds.length) {
            throw new BadRequestError('Duplicate products are not allowed in a bundle');
        }

        const products = await this.bundles.findProductsByIds(productIds);

        if (products.length !== uniqueProductIds.size) {
            throw new NotFoundError('One or more products in the bundle were not found');
        }

        const inactiveProduct = products.find(product => !product.isActive);

        if (inactiveProduct) {
            throw new BadRequestError(`Cannot add inactive product "${inactiveProduct.name}" to a bundle`);
        }
    }

    private mapItemData(item: BundleItemInput) {
        return {
            productId: item.productId,
            isFixed: item.isFixed,
            fixedQuantity: item.isFixed ? item.fixedQuantity : null,
            minQuantity: item.isFixed ? null : item.minQuantity,
            maxQuantity: item.isFixed ? null : item.maxQuantity,
            defaultQuantity: item.defaultQuantity
        };
    }

    private withComputedPrice<T extends {
        items: Array<{ defaultQuantity: number; product: { price: number } }>;
        discountType: string | null;
        discountValue: number | null;
    }>(bundle: T) {
        const subtotal = bundle.items.reduce((sum, item) => sum + item.product.price * item.defaultQuantity, 0);
        let price = subtotal;

        if (bundle.discountType === 'PERCENTAGE' && bundle.discountValue) {
            price = subtotal - (subtotal * bundle.discountValue / 100);
        } else if (bundle.discountType === 'FLAT' && bundle.discountValue) {
            price = Math.max(0, subtotal - bundle.discountValue);
        }

        return { ...bundle, subtotal, price };
    }

    private buildBundleWhere(input: ListBundlesQueryInput) {
        const where: Prisma.BundleWhereInput = {};

        if (input.search) {
            where.name = {
                contains: input.search,
                mode: 'insensitive'
            };
        }

        if (input.isActive !== undefined) where.isActive = input.isActive === 'true';

        return where;
    }

    private ensurePrimaryImage(images: BundleImageInput[]) {
        if (images.length > 0 && !images.some(img => img.isPrimary)) {
            images[0].isPrimary = true;
        }

        return images;
    }

    private validateBundleId(bundleId: number) {
        if (!bundleId || Number.isNaN(bundleId)) {
            throw new BadRequestError('Bundle ID is required and must be a number');
        }
    }
}
