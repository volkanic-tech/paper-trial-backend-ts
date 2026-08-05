import bcrypt from 'bcryptjs';
import { Prisma } from '../../../generated/prisma/client';
import { UnauthorizedError } from "../../common/error";
import { CustomerRepository } from "./customer.repository";
import { CreateUserInput, ListUsersQueryInput, LoginUserSchemaInput, UpdateUserInput } from "./customer.schema";
import { JwtService } from '../../../utils/jwt.service';
import { CustomerPolicyService } from './customer-policy.service';

export class CustomerService {
    constructor(
        private readonly customerRepository: CustomerRepository,
        private readonly jwtService: JwtService,
        private readonly customerPolicyService: CustomerPolicyService
    ) { }

    register = async (data: CreateUserInput) => {
        const existingCustomer = await this.customerRepository.findByEmail(data.email);

        if (existingCustomer) {
            throw new UnauthorizedError(`Customer with email ${data.email} already exists`);
        }

        const phoneExists = await this.customerRepository.findByPhone(data.phone);

        if (phoneExists) {
            throw new UnauthorizedError(`Customer with phone ${data.phone} already exists`);
        }

        const hashedPassword = await bcrypt.hash(data.password, 10);

        const newCustomer = await this.customerRepository.create({
            ...data,
            password: hashedPassword
        });

        const token = this.jwtService.signCustomerToken(newCustomer);

        return {
            token,
            user: await this.customerRepository.findSafeById(newCustomer.id)
        };

    }

    login = async (data: LoginUserSchemaInput) => {

        const customer = await this.customerPolicyService.assertCustomerExistsByEmail(data.email);

        const isPasswordValid = await bcrypt.compare(data.password, customer.password);

        if (!isPasswordValid) {
            throw new UnauthorizedError(`Invalid credentials`);
        }

        if (!customer.isActive) {
            throw new UnauthorizedError(`Customer account is inactive`);
        }

        const token = this.jwtService.signCustomerToken(customer);

        return {
            token,
            user: await this.customerRepository.findSafeById(customer.id)
        };

    }

    me = async (customerId: number) => {
        return await this.customerRepository.findSafeById(customerId);
    }

    changeActiveStatus = async (customerId: number, isActive: boolean) => {
        await this.customerPolicyService.assertCustomerExists(customerId);

        return await this.customerRepository.changeActiveStatus(customerId, isActive);
    }

    updateCustomerProfile = async (customerId: number, data: UpdateUserInput) => {

        const customer = await this.customerPolicyService.assertCustomerExists(customerId);

        if (!customer) {
            throw new UnauthorizedError(`Customer with ID ${customerId} not found`);
        }

        if (data.password) {
            const hashedPassword = await bcrypt.hash(data.password, 10);
            data.password = hashedPassword;
        }

        return await this.customerRepository.update(data, customerId);

    }

    listCustomers = async (query: ListUsersQueryInput) => {
        const skip = (query.page - 1) * query.limit;
        const where: Prisma.UserWhereInput = {};

        if (query.search) {
            where.OR = [
                { firstName: { contains: query.search } },
                { lastName: { contains: query.search } },
                { email: { contains: query.search } },
                { phone: { contains: query.search } }
            ];
        }

        if (query.isActive !== undefined) {
            where.isActive = query.isActive === 'true';
        }

        if (query.isInternal !== undefined) {
            where.isInternal = query.isInternal === 'true';
        }

        const totalCount = await this.customerRepository.count(where);
        const customers = await this.customerRepository.findMany(where, skip, query.limit);
        const totalPages = Math.ceil(totalCount / query.limit);

        return {
            customers,
            pagination: {
                currentPage: query.page,
                totalPages,
                totalCount,
                limit: query.limit,
                hasNextPage: query.page < totalPages,
                hasPreviousPage: query.page > 1
            }
        };
    }

    getCustomerById = async (customerId: number) => {
        const customer = await this.customerPolicyService.assertCustomerExists(customerId);
        return customer;
    }

}