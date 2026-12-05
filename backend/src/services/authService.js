import bcrypt from "bcrypt";
import { randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import { AppError } from "../errors/AppError.js";
import { env } from "../config/env.js";

export class AuthService {
  constructor(authRepository, logger) {
    this.authRepository = authRepository;
    this.logger = logger;
  }

  async register({ firstName, lastName, email, password }) {
    const existingCustomer = await this.authRepository.findByEmail(email);
    if (existingCustomer) {
      throw new AppError("An account with this email already exists", 409);
    }

    const customer = await this.authRepository.createCustomer({
      customerId: `C${randomBytes(6).toString("hex").toUpperCase()}`,
      firstName,
      lastName,
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: "CUSTOMER"
    });

    return {
      customerId: customer.customerId,
      firstName: customer.firstName,
      lastName: customer.lastName
    };
  }

  async login(customerId, password) {
    const customer = await this.authRepository.findByCustomerId(customerId);
    if (!customer || !customer.isActive) {
      throw new AppError("Invalid customer ID or password", 401);
    }

    const matches = await bcrypt.compare(password, customer.passwordHash);
    if (!matches) {
      throw new AppError("Invalid customer ID or password", 401);
    }

    const token = jwt.sign(
      { customerId: customer.customerId, role: customer.role },
      env.jwtSecret,
      {
        algorithm: "HS256",
        expiresIn: env.jwtExpiresIn,
        issuer: env.jwtIssuer,
        audience: env.jwtAudience
      }
    );

    return {
      token,
      customer: {
        customerId: customer.customerId,
        firstName: customer.firstName,
        lastName: customer.lastName,
        role: customer.role
      }
    };
  }

  async getCurrentUser(customerId) {
    const customer = await this.authRepository.findSafeByCustomerId(customerId);
    if (!customer || !customer.isActive) {
      throw new AppError("Unauthorized", 401);
    }
    return {
      customerId: customer.customerId,
      firstName: customer.firstName,
      lastName: customer.lastName,
      role: customer.role
    };
  }
}
