import prisma from "../../../config/prisma";
import { Prisma } from "../../../generated/prisma/client";
import { UserCreateInput, UserUpdateInput } from "../../../generated/prisma/models";

export const safeCustomerSelect = {
    id: true,
    firstName: true,
    lastName: true,
    email: true,
    address: true,
    phone: true,
    isActive: true,
    createdAt: true
} satisfies Prisma.UserSelect;

export type SafeCustomer = Prisma.UserGetPayload<{ select: typeof safeCustomerSelect }>;

export class CustomerRepository {

    findById = (id: number) => {
        return prisma.user.findUnique({ where: { id } });
    }

    findByEmail = (email: string) => {
        return prisma.user.findUnique({ where: { email } });
    }

    findByPhone = (phone: string) => {
        return prisma.user.findFirst({ where: { phone } });
    }

    create = (data: UserCreateInput) => {
        return prisma.user.create({ data });
    }

    update = (data: UserUpdateInput, id: number) => {
        return prisma.user.update({ where: { id }, data });
    }

    changeActiveStatus = (id: number, isActive: boolean) => {
        return prisma.user.update({
            where: { id },
            data: { isActive },
            select: safeCustomerSelect
        });
    }

    findSafeById = (id: number) => {
        return prisma.user.findUnique({
            where: { id },
            select: safeCustomerSelect
        });
    }

    findMany = (where: Prisma.UserWhereInput, skip: number, take: number) => {
        return prisma.user.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip,
            take,
            select: safeCustomerSelect
        });
    }

    count = (where: Prisma.UserWhereInput) => {
        return prisma.user.count({ where });
    }

}