import { test, expect } from "bun:test";
import { renderTotal } from "../src/index.ts";

test("renders a total in currency units", () => {
  expect(renderTotal(1250)).toBe("Total: 12.50");
});
