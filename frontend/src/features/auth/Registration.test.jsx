import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { authService } from "./authService.js";
import { Registration } from "./Registration.jsx";

vi.mock("./authService.js", () => ({
  authService: { register: vi.fn() }
}));

function renderRegistration() {
  return render(
    <MemoryRouter>
      <Registration />
    </MemoryRouter>
  );
}

describe("Registration", () => {
  beforeEach(() => vi.clearAllMocks());

  it("validates required fields and password confirmation", async () => {
    const user = userEvent.setup();
    renderRegistration();

    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(screen.getByText("First name is required")).toBeInTheDocument();
    expect(screen.getByText("Last name is required")).toBeInTheDocument();
    expect(screen.getByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password must be at least 12 characters")).toBeInTheDocument();
    expect(authService.register).not.toHaveBeenCalled();
  });

  it("submits valid details and shows the assigned Customer ID", async () => {
    const user = userEvent.setup();
    authService.register.mockResolvedValue({
      data: { data: { customerId: "C123ABC", firstName: "Ada", lastName: "Lovelace" } }
    });
    renderRegistration();

    await user.type(screen.getByLabelText("First name"), "Ada");
    await user.type(screen.getByLabelText("Last name"), "Lovelace");
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "correct horse");
    await user.type(screen.getByLabelText("Confirm password"), "correct horse");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText(/C123ABC/)).toBeInTheDocument();
    expect(authService.register).toHaveBeenCalledWith({
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
      password: "correct horse"
    });
  });
});
