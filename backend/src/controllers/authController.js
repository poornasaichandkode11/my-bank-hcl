import { env } from "../config/env.js";

export class AuthController {
  constructor(authService) {
    this.authService = authService;
  }

  register = async (req, res, next) => {
    try {
      const customer = await this.authService.register(req.body);
      res.status(201).json({
        success: true,
        message: "Registration successful",
        data: customer
      });
    } catch (error) {
      next(error);
    }
  };

  login = async (req, res, next) => {
    try {
      const { customerId, password } = req.body;
      const result = await this.authService.login(customerId, password);
      res.cookie("auth_token", result.token, {
        httpOnly: true,
        secure: env.nodeEnv === "production",
        sameSite: "strict",
        path: "/",
        maxAge: 15 * 60 * 1000
      });
      res.status(200).json({
        success: true,
        message: "Login successful",
        data: result.customer
      });
    } catch (error) {
      next(error);
    }
  };

  logout = async (req, res) => {
    res.clearCookie("auth_token", {
      httpOnly: true,
      secure: env.nodeEnv === "production",
      sameSite: "strict",
      path: "/"
    });
    res.status(200).json({ success: true, message: "Logout successful" });
  };

  getCurrentUser = async (req, res, next) => {
    try {
      const customer = await this.authService.getCurrentUser(req.user.customerId);
      res.status(200).json({ success: true, data: customer });
    } catch (error) {
      next(error);
    }
  };
}
