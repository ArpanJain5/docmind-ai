import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { registerAndOpenDocuments } from "./helpers.js";

const ARTICLE = fileURLToPath(new URL("./fixtures/article.pdf", import.meta.url));
const BLANK = fileURLToPath(new URL("./fixtures/blank.pdf", import.meta.url));

// A short document is summarized in one step, so this is quick with the fake AI and with a real one.
// (A long document needs many AI calls. That is tested in the unit tests, not in the browser.)

test("a document is summarized, the summary is saved, and it comes back after a refresh", async ({ page }) => {
  await registerAndOpenDocuments(page);
  await page.locator("#pdf-input").setInputFiles(ARTICLE);
  await expect(page.getByText("Text ready")).toBeVisible();

  await page.getByRole("button", { name: "Summarize article.pdf" }).click();

  const summary = page.getByRole("region", { name: "Summary of article.pdf" });
  await expect(page.getByRole("button", { name: "Hide the summary of article.pdf" })).toBeVisible({ timeout: 60_000 });
  await expect(summary).toHaveText(/\S/); // there is a summary text
  await expect(page.getByRole("button", { name: "Summarize article.pdf again" })).toBeVisible();

  // The server saved it: after a refresh the page offers to show it, and shows the same text
  const written = await summary.innerText();
  await page.reload();
  await expect(page.getByText("Text ready")).toBeVisible();
  await page.getByRole("button", { name: "Show the summary of article.pdf" }).click();
  await expect(page.getByRole("region", { name: "Summary of article.pdf" })).toHaveText(written);
});

test("a PDF without text cannot be summarized", async ({ page }) => {
  await registerAndOpenDocuments(page);
  await page.locator("#pdf-input").setInputFiles(BLANK);
  await expect(page.getByText("No text found", { exact: true })).toBeVisible();

  await expect(page.getByRole("button", { name: /Summarize blank.pdf/ })).toHaveCount(0);
});