import { expect, test } from "bun:test";
import { privateDataDirectory } from "./paths";

test("runtime data cannot be stored in the public root or its descendants", () => {
  expect(() => privateDataDirectory("/app/dist", "/app/dist")).toThrow();
  expect(() => privateDataDirectory("/app/dist/private", "/app/dist")).toThrow();
  expect(() => privateDataDirectory("/app/dist/assets/../data", "/app/dist")).toThrow();
});

test("private data outside the public root remains usable", () => {
  expect(privateDataDirectory("/private/verdict", "/app/dist")).toBe("/private/verdict");
  expect(privateDataDirectory("/app/dist-private", "/app/dist")).toBe("/app/dist-private");
});
