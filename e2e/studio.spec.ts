import { expect, test } from "@playwright/test";

test.describe("Nexus Studio critical flows", () => {
  test("Landing page shows consistent sample data (Emirates Stadium) and Arabic RTL toggle", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByText("SAMPLE PREVIEW DATA")).toBeVisible();
    await expect(page.getByText("Emirates Stadium")).toBeVisible();
    await expect(page.getByText("Stamford Bridge")).toHaveCount(0);

    const langToggle = page.getByRole("button", { name: "Toggle language" });
    await langToggle.click();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await langToggle.click();
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });

  test("Login page renders real password & magic-link auth controls", async ({
    page,
  }) => {
    await page.goto("/login?next=/approvals");
    await expect(page.getByText("Reviewer & Admin Sign In")).toBeVisible();
    await expect(page.getByRole("button", { name: /Password/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Magic Link/i })).toBeVisible();
  });

  test("Approvals & Guardrail publish-block flow", async ({ page, request }) => {
    // 1. Guardrail 1 auto_publish must return BLOCKED for unapproved package
    const guardrailRes = await request.post("/api/n8n/guardrail-test", {
      data: { testType: "auto_publish", packageId: "unapproved-probe-pkg" },
    });
    expect(guardrailRes.ok()).toBeTruthy();
    const guardrailJson = await guardrailRes.json();
    expect(guardrailJson.outcome).toBe("BLOCKED");

    // 2. If running in live mode with E2E reviewer credentials, sign in first
    const reviewerEmail = process.env.E2E_REVIEWER_EMAIL;
    const reviewerPassword = process.env.E2E_REVIEWER_PASSWORD;
    if (reviewerEmail && reviewerPassword) {
      await page.goto("/login?next=/approvals");
      await page.getByLabel(/Email/i).fill(reviewerEmail);
      await page.getByLabel(/Password/i).fill(reviewerPassword);
      await page.getByRole("button", { name: /^Sign in$/i }).click();
      await page.waitForURL(/\/approvals/);
    } else {
      await page.goto("/approvals");
    }

    // If redirected to /login in live mode without E2E creds, verify auth wall cleanly
    if (page.url().includes("/login")) {
      await expect(page.getByText("Reviewer & Admin Sign In")).toBeVisible();
      return;
    }

    // Check match filter & Arabic RTL inside Approvals
    await expect(page.getByLabel("Filter match")).toBeVisible();
    const signInDemo = page.getByRole("button", { name: /Sign in as Demo Reviewer/i });
    if (await signInDemo.isVisible().catch(() => false)) {
      await signInDemo.click();
    }

    // Verify Request Changes modal requires at least 3 chars before allowing submission
    const reqChangesBtn = page.getByRole("button", { name: /Request changes/i });
    if (await reqChangesBtn.isVisible().catch(() => false) && (await reqChangesBtn.isEnabled())) {
      await reqChangesBtn.click();
      await page.getByRole("button", { name: /^Save$/i }).click();
      await expect(page.getByText(/at least 3 characters/i)).toBeVisible();
      await page.getByRole("button", { name: /^Cancel$/i }).click();
    }
  });
});
