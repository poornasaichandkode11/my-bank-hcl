import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

process.env.JWT_SECRET ||= "test-secret-with-at-least-32-characters";
process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/mybank-test";
process.env.FRONTEND_URL ||= "http://localhost:5173";

describe("Health API", () => {
  it("returns API health", async () => {
    const response = await request(createApp()).get("/api/health");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "My Bank API is running"
    });
  });
});
