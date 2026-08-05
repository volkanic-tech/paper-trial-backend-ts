import prisma from '../../config/prisma';
import { Prisma } from '../../generated/prisma/client';

const bundleInclude = {
    items: {
        include: {
            product: {
                select: {
                    id: true,
                    name: true,
                    sku: true,
                    price: true,
                    stock: true,
                    isActive: true
                }
            }
        }
    },
    images: {
        orderBy: {
            isPrimary: 'desc' as const
        }
    }
} satisfies Prisma.BundleInclude;

export class BundleRepository {
    findById(id: number) {
        return prisma.bundle.findUnique({ where: { id }, include: bundleInclude });
    }

    findProductsByIds(ids: number[]) {
        return prisma.product.findMany({ where: { id: { in: ids } } });
    }

    create(data: Prisma.BundleCreateInput) {
        return prisma.bundle.create({ data, include: bundleInclude });
    }

    update(id: number, data: Prisma.BundleUpdateInput) {
        return prisma.bundle.update({ where: { id }, data, include: bundleInclude });
    }

    delete(id: number) {
        return prisma.bundle.delete({ where: { id } });
    }

    count(where: Prisma.BundleWhereInput) {
        return prisma.bundle.count({ where });
    }

    findMany(
        where: Prisma.BundleWhereInput,
        skip: number,
        take: number,
        orderBy: Prisma.BundleOrderByWithRelationInput
    ) {
        return prisma.bundle.findMany({ where, skip, take, orderBy, include: bundleInclude });
    }
}
