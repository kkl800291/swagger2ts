#!/usr/bin/env node

import { writeFile, mkdir } from "node:fs/promises";
import { resolve, join } from "node:path";
import { loadSpec } from "./utils/http.js";
import { SwaggerParser } from "./core/parser.js";
import { CodeGenerator } from "./core/generator.js";
import type { GeneratorOptions } from "./core/types.js";

interface CliArgs {
  input: string;
  output: string;
  requestImport: string;
}

function parseArgs(): CliArgs {
  const args = process.argv.slice(2);
  const parsed: CliArgs = {
    input: "",
    output: "./src/api",
    requestImport: "@/utils/request",
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case "--input":
      case "-i":
        parsed.input = args[++i];
        break;
      case "--output":
      case "-o":
        parsed.output = args[++i];
        break;
      case "--request":
      case "-r":
        parsed.requestImport = args[++i];
        break;
      case "--help":
      case "-h":
        printHelp();
        process.exit(0);
    }
  }

  // Positional arg as input
  if (!parsed.input && args[0] && !args[0].startsWith("-")) {
    parsed.input = args[0];
  }

  return parsed;
}

function printHelp() {
  console.log(`
swagger2ts - Generate TypeScript API client from Swagger/OpenAPI

Usage:
  swagger2ts <input> [options]
  swagger2ts --input <url-or-file> --output <dir>

Options:
  -i, --input <path>     Swagger JSON URL or local file path (required)
  -o, --output <dir>     Output directory (default: ./src/api)
  -r, --request <path>   Request util import path (default: @/utils/request)
  -h, --help             Show help

Examples:
  swagger2ts https://petstore.swagger.io/v2/swagger.json
  swagger2ts ./swagger.json -o ./src/api
  swagger2ts -i https://api.example.com/openapi.json -o ./src/services
`);
}

async function main() {
  const args = parseArgs();

  if (!args.input) {
    console.error("Error: --input is required. Use --help for usage.");
    process.exit(1);
  }

  console.log(`📥 Loading spec from: ${args.input}`);
  const spec = await loadSpec(args.input);
  console.log(`✅ Loaded: ${spec.info.title} v${spec.info.version}`);

  const parser = new SwaggerParser(spec);
  const endpoints = parser.parseEndpoints();
  console.log(`📊 Found ${endpoints.length} endpoints, ${Object.keys(parser.getSchemas()).length} schemas`);

  const generator = new CodeGenerator(parser, {
    requestImport: args.requestImport,
    splitByTag: true,
    basePath: "",
  });

  const { types, services, index } = generator.generate();

  // Write files
  const outDir = resolve(process.cwd(), args.output);
  await mkdir(outDir, { recursive: true });

  // types.ts
  await writeFile(join(outDir, "types.ts"), types);
  console.log(`  📝 types.ts (${Object.keys(parser.getSchemas()).length} interfaces)`);

  // Service files
  for (const [tag, code] of services) {
    await writeFile(join(outDir, `${tag}.ts`), code);
    console.log(`  📝 ${tag}.ts`);
  }

  // index.ts
  await writeFile(join(outDir, "index.ts"), index);
  console.log(`  📝 index.ts`);

  console.log(`\n🎉 Done! Generated ${services.size + 2} files in ${args.output}`);
}

main().catch((err) => {
  console.error(`❌ Error: ${err.message}`);
  process.exit(1);
});
