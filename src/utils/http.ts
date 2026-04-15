import { readFile } from "node:fs/promises";
import type { OpenAPISpec } from "../core/types.js";

/** Load Swagger/OpenAPI spec from URL or local file */
export async function loadSpec(input: string): Promise<OpenAPISpec> {
  let raw: string;

  if (input.startsWith("http://") || input.startsWith("https://")) {
    const res = await fetch(input);
    if (!res.ok) {
      throw new Error(`Failed to fetch: ${res.status} ${res.statusText}`);
    }
    raw = await res.text();
  } else {
    raw = await readFile(input, "utf-8");
  }

  try {
    return JSON.parse(raw) as OpenAPISpec;
  } catch {
    throw new Error("Invalid JSON: unable to parse Swagger/OpenAPI spec");
  }
}
