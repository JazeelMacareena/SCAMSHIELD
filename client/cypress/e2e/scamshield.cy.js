// End-to-end tests for SCAMSHIELD.
// They use a new account each run, so they can run many times.

const stamp = Date.now();
const user = {
  name: "Cypress Tester",
  email: `cypress${stamp}@example.test`,
  password: "Cypress-test-2026"
};
const title = `Cypress test report ${stamp}`;

function signIn() {
  cy.visit("/signin");
  cy.get("#signin-email").clear().type(user.email);
  cy.get("#signin-password").type(user.password);
  cy.get("form").contains("button", "Sign in").click();
  cy.contains("Sign out").should("be.visible");
}

describe("SCAMSHIELD", () => {
  it("shows the public home page with the report list", () => {
    cy.visit("/");
    cy.contains("SCAMSHIELD");
    cy.contains("Community scam reports");
    cy.contains("a", "Create an account").should("be.visible");
    cy.contains("a", "Sign in").should("be.visible");
  });

  it("signs up a new user", () => {
    cy.visit("/signup");
    cy.get("#signup-name").type(user.name);
    cy.get("#signup-email").type(user.email);
    cy.get("#signup-password").type(user.password);
    cy.get("#signup-confirm").type(user.password);
    cy.get("form").contains("button", "Create account").click();
    cy.url().should("include", "/signin");
    cy.contains("Account created");
  });

  it("signs in and shows My Profile and Sign out in the navbar", () => {
    signIn();
    cy.get("nav").contains("Account").should("have.attr", "href", "/profile");
    cy.get("nav").contains("Overview").should("have.attr", "aria-current", "page");
  });

  it("hides admin pages and moderation numbers from normal users", () => {
    signIn();
    cy.get("nav").should("not.contain", "Indicators");
    cy.get("nav").should("not.contain", "Moderation");
    cy.get("nav").should("not.contain", "Users");
    cy.contains("Moderation dashboard").should("not.exist");
    cy.visit("/indicators");
    cy.contains("Access restricted").should("be.visible");
  });

  it("creates, views, edits and deletes a report", () => {
    signIn();

    // Create
    cy.get("nav").contains("Report").click();
    cy.get("#report-title").type(title);
    cy.get("#report-type").select("fake_job");
    cy.get("#report-description").type("A fake job offer asked me to pay for training first.");
    cy.get("#report-evidence").type("jobs@fake-hiring.example");
    cy.contains("button", "Submit report").click();
    cy.contains("Your report has been submitted for review.");

    // New reports are pending, so they show under "My reports"
    cy.contains("h2", "My reports");

    // Read (details page)
    cy.contains("article", title).within(() => {
      cy.contains("View details").click();
    });
    cy.contains("h1", title);
    cy.contains("Fake job");

    // Update
    cy.contains("Edit report").click();
    cy.get("#edit-title").clear().type(`${title} (edited)`);
    cy.contains("button", "Save changes").click();
    cy.contains("h1", `${title} (edited)`);

    // Delete (Cypress accepts the confirm box automatically)
    cy.contains("button", "Delete report").click();
    cy.contains("Report deleted.");
    cy.contains(`${title} (edited)`).should("not.exist");
  });

  it("searches reports on the home page", () => {
    cy.visit("/");
    cy.get('input[aria-label="Search reports"]').type("phishing{enter}");
    cy.contains("Community scam reports");
  });

  it("signs out", () => {
    signIn();
    cy.contains("button", "Sign out").click();
    cy.url().should("include", "/signin");
  });
});
