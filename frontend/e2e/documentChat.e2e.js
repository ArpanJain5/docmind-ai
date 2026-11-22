import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { registerAndOpenDocuments } from "./helpers.js";

import { defineConfig } from "@playwright/test";

// The robot tests need the BACKEND running on port 8080 (start it yourself).
// The frontend is started by Playwright when it is not running yet.
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.js", // the name keeps these files away from Vitest
  timeout: 30_000,
  reporter: "list",
  use: {
    baseURL: "http://localhost:5173",
    trace: "retain-on-failure", // a recording of what the robot saw, only when a test fails
  },
  webServer: {
    command: "npm run dev -- --port 5173 --strictPort", // fail loudly instead of picking another port
    url: "http://localhost:5173",
    reuseExistingServer: true, // use the frontend you already started, if there is one
    timeout: 60_000,
  },
});

const ARTICLE = fileURLToPath(new URL("./fixtures/article.pdf", import.meta.url));
const BLANK = fileURLToPath(new URL("./fixtures/blank.pdf", import.meta.url));
const LONG = fileURLToPath(new URL("./fixtures/long.pdf", import.meta.url));

// These tests need the backend to answer chat messages (the fake AI or a working real one)

test("a chat about a document shows which document it is about, and survives deleting the document", async ({ page }) => {
  await registerAndOpenDocuments(page);
  await page.locator("#pdf-input").setInputFiles(ARTICLE);
  await expect(page.getByText("Text ready")).toBeVisible();

  await page.getByRole("link", { name: "Back to chat" }).click();
  await page.getByLabel("Chat about a document").selectOption({ label: "article.pdf (3 pages)" });
  await page.getByLabel("Your message").fill("What is this document about?");
  await page.getByRole("button", { name: "Send" }).click();

  // The banner and the chat in the sidebar (the reply can take a few seconds)
  await expect(page.locator(".docchat-banner")).toContainText("article.pdf", { timeout: 20_000 });
  await expect(
    page.getByRole("button", {
      name: "What is this document about?",
      exact: true,
    })
  ).toBeVisible({ timeout: 20_000 });

  // A short document is read whole, and the answer says so
  await expect(page.getByText("Sources: the whole document")).toBeVisible();
  await expect(page.getByLabel("Chat about a document")).toHaveCount(0);

  // Delete the document: the chat stays, but it is an ordinary chat now
  await page.getByRole("link", { name: "Documents" }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete article.pdf" }).click();
  await expect(page.getByText("No documents yet")).toBeVisible();

  await page.getByRole("link", { name: "Back to chat" }).click();
  await expect(
    page.getByRole("button", {
      name: "What is this document about?",
      exact: true,
    })
  ).toBeVisible();
  await expect(page.locator(".docchat-banner")).toHaveCount(0);
});

test("a PDF without text is not offered for a chat", async ({ page }) => {
  await registerAndOpenDocuments(page);
  await page.locator("#pdf-input").setInputFiles(BLANK);
  await expect(page.getByText("No text found", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Back to chat" }).click();

  await expect(page.getByText(/upload one with readable text/)).toBeVisible();
  await expect(page.getByLabel("Chat about a document")).toHaveCount(0);
});

test("a question about the LAST page of a long document is answered from that page", async ({ page }) => {
  await registerAndOpenDocuments(page);
  await page.locator("#pdf-input").setInputFiles(LONG);
  await expect(page.getByText("Text ready")).toBeVisible();

  await page.getByRole("link", { name: "Back to chat" }).click();
  await page.getByLabel("Chat about a document").selectOption({ label: "long.pdf (14 pages)" });
  await expect(page.getByText("This document is long")).toBeVisible();

  await page.getByLabel("Your message").fill("What is the final secret word?");
  await page.getByRole("button", { name: "Send" }).click();

  await expect(page.locator(".docchat-banner")).toContainText("parts that match your question", {
    timeout: 20_000,
  });

  // The answer tells which pages it is based on, and the explanation opens on a click
  const sources = page.getByText(/Sources: pages? \d/);
  await expect(sources).toBeVisible({ timeout: 30_000 });
  await sources.click();
  await expect(page.getByText(/DocMind read these pages of long.pdf/)).toBeVisible();

  // The secret word sits on page 14. A real AI answers KANGAROO, the fake AI lists the words it found.
  await expect(page.locator(".bubble.assistant:not(.typing)").last()).toContainText(
    /KANGAROO|final, secret, word/,
    { timeout: 30_000 }
  );
});