#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { writeFile, mkdir } from "node:fs/promises";
import { resolve, join } from "node:path";
import { loadSpec } from "./utils/http.js";
import { SwaggerParser } from "./core/parser.js";
import { CodeGenerator } from "./core/generator.js";

const server = new McpServer({
  name: "swagger2ts",
  version: "1.0.0",
});

// Tool 1: 从 Swagger 生成 TypeScript 代码（返回文本）
server.tool(
  "swagger_to_typescript",
  "读取 Swagger/OpenAPI JSON，生成 TypeScript 类型定义和 API 请求函数",
  {
    input: z.string().describe("Swagger JSON 的 URL 或本地文件路径"),
    requestImport: z
      .string()
      .default("@/utils/request")
      .describe("request 工具函数的导入路径"),
  },
  async ({ input, requestImport }) => {
    const spec = await loadSpec(input);
    const parser = new SwaggerParser(spec);
    const generator = new CodeGenerator(parser, { requestImport, splitByTag: true, basePath: "" });

    const endpoints = parser.parseEndpoints();
    const schemas = parser.getSchemas();
    const { types, services, index } = generator.generate();

    let output = `# ${spec.info.title} v${spec.info.version}\n\n`;
    output += `Found **${endpoints.length}** endpoints, **${Object.keys(schemas).length}** schemas\n\n`;

    output += `## types.ts\n\n\`\`\`typescript\n${types}\n\`\`\`\n\n`;

    for (const [tag, code] of services) {
      output += `## ${tag}.ts\n\n\`\`\`typescript\n${code}\n\`\`\`\n\n`;
    }

    output += `## index.ts\n\n\`\`\`typescript\n${index}\n\`\`\`\n`;

    return { content: [{ type: "text", text: output }] };
  }
);

// Tool 2: 生成并写入文件
server.tool(
  "swagger_generate_files",
  "读取 Swagger/OpenAPI JSON，生成 TypeScript 文件并写入到指定目录",
  {
    input: z.string().describe("Swagger JSON 的 URL 或本地文件路径"),
    outputDir: z.string().describe("输出目录的绝对路径"),
    requestImport: z
      .string()
      .default("@/utils/request")
      .describe("request 工具函数的导入路径"),
  },
  async ({ input, outputDir, requestImport }) => {
    const spec = await loadSpec(input);
    const parser = new SwaggerParser(spec);
    const generator = new CodeGenerator(parser, { requestImport, splitByTag: true, basePath: "" });

    const endpoints = parser.parseEndpoints();
    const schemas = parser.getSchemas();
    const { types, services, index } = generator.generate();

    const outDir = resolve(outputDir);
    await mkdir(outDir, { recursive: true });

    const files: string[] = [];

    await writeFile(join(outDir, "types.ts"), types);
    files.push("types.ts");

    for (const [tag, code] of services) {
      await writeFile(join(outDir, `${tag}.ts`), code);
      files.push(`${tag}.ts`);
    }

    await writeFile(join(outDir, "index.ts"), index);
    files.push("index.ts");

    const summary = [
      `✅ Generated from: ${spec.info.title} v${spec.info.version}`,
      `📊 ${endpoints.length} endpoints, ${Object.keys(schemas).length} schemas`,
      `📁 ${files.length} files written to ${outDir}:`,
      ...files.map((f) => `  - ${f}`),
    ].join("\n");

    return { content: [{ type: "text", text: summary }] };
  }
);

// Tool 3: 预览端点列表
server.tool(
  "swagger_list_endpoints",
  "读取 Swagger/OpenAPI JSON，列出所有 API 端点",
  {
    input: z.string().describe("Swagger JSON 的 URL 或本地文件路径"),
  },
  async ({ input }) => {
    const spec = await loadSpec(input);
    const parser = new SwaggerParser(spec);
    const endpoints = parser.parseEndpoints();

    let output = `# ${spec.info.title} v${spec.info.version}\n\n`;
    output += `| Method | Path | OperationId | Summary |\n`;
    output += `|--------|------|-------------|----------|\n`;

    for (const ep of endpoints) {
      output += `| ${ep.method} | ${ep.path} | ${ep.operationId} | ${ep.summary} |\n`;
    }

    output += `\n**Total: ${endpoints.length} endpoints**\n`;
    return { content: [{ type: "text", text: output }] };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("swagger2ts MCP Server running on stdio");
}

main().catch(console.error);
