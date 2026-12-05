import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { SignIn, SignUp, signInFields, signUpFields } from "../src/AuthForms";

function form(fields) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

function render(component) {
  return renderToStaticMarkup(<MemoryRouter>{component}</MemoryRouter>);
}

describe("SignIn", () => {
  it("renders labeled email and password fields and the sign-in action", () => {
    const html = render(<SignIn onSubmit={() => {}} defaultEmail="demo@example.test" notice="Account created." />);
    expect(html).toContain('for="signin-email"');
    expect(html).toContain('for="signin-password"');
    expect(html).toContain('type="password"');
    expect(html).toContain('value="demo@example.test"');
    expect(html).toContain('role="status"');
    expect(html).toContain(">Sign in</button>");
  });

  it("normalizes the email and preserves the password as entered", () => {
    expect(signInFields(form({ email: " Demo@Example.Test ", password: " pass word " })))
      .toEqual({ email: "demo@example.test", password: " pass word " });
  });
});

describe("SignUp", () => {
  const fields = {
    name: " Sample Person ",
    email: " Demo@Example.Test ",
    password: "DemoPass-word1",
    "confirm-password": "DemoPass-word1"
  };

  it("renders labeled name, email, password and confirmation inputs", () => {
    const html = render(<SignUp onSubmit={() => {}} />);
    for (const name of ["name", "email", "password", "confirm"]) {
      expect(html).toContain('for="signup-' + name + '"');
    }
    expect(html).toMatch(/autocomplete="new-password"/i);
    expect(html).toContain(">Create account</button>");
  });

  it("returns normalized account fields without the confirmation field", () => {
    expect(signUpFields(form(fields))).toEqual({
      name: "Sample Person", email: "demo@example.test", password: "DemoPass-word1"
    });
  });

  it("rejects mismatched confirmation before submitting", () => {
    expect(() => signUpFields(form({ ...fields, "confirm-password": "different" })))
      .toThrow("Passwords do not match.");
  });

  it("rejects a short password and a password over the bcrypt byte limit", () => {
    for (const [password, message] of [["short", /at least 8/], ["中".repeat(25), /at most 72 bytes/]]) {
      expect(() => signUpFields(form({ ...fields, password, "confirm-password": password }))).toThrow(message);
    }
  });
});
