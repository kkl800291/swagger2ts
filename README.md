# swagger2ts

> Generate TypeScript API client code from Swagger/OpenAPI specs.

支持 **Swagger 2.0** 和 **OpenAPI 3.0**，提供 **CLI** 和 **MCP Server** 两种使用方式。

## Features

- 🔄 支持 Swagger 2.0 和 OpenAPI 3.0
- 📦 自动生成 TypeScript 接口（interfaces）
- 🛠 自动生成类型安全的 API 请求函数
- 📂 按 Tag 自动分模块生成文件
- 🤖 MCP Server 模式，可在 Windsurf/Cursor 中直接调用
- 🖥 CLI 模式，一行命令生成代码

## Quick Start

```bash
# Install
npm install
npm run build

# CLI: Generate from Swagger URL
node dist/cli.js https://petstore.swagger.io/v2/swagger.json -o ./output

# CLI: Generate from local file
node dist/cli.js ./swagger.json -o ./src/api
```

## CLI Usage

```bash
swagger2ts <input> [options]

Options:
  -i, --input <path>     Swagger JSON URL or local file path
  -o, --output <dir>     Output directory (default: ./src/api)
  -r, --request <path>   Request util import path (default: @/utils/request)
  -h, --help             Show help
```

### Example

```bash
swagger2ts https://petstore.swagger.io/v2/swagger.json -o ./src/api
```

Generated output:
```
src/api/
├── types.ts          # All TypeScript interfaces
├── pet.ts            # Pet module API functions
├── store.ts          # Store module API functions
├── user.ts           # User module API functions
└── index.ts          # Barrel file
```

## MCP Server Usage

Add to your Windsurf/Cursor MCP config:

```json
{
  "mcpServers": {
    "swagger2ts": {
      "command": "node",
      "args": ["/path/to/swagger2ts/dist/mcp.js"]
    }
  }
}
```

### MCP Tools

| Tool | Description |
|------|-------------|
| `swagger_to_typescript` | Read Swagger JSON and return generated TypeScript code |
| `swagger_generate_files` | Read Swagger JSON and write generated files to disk |
| `swagger_list_endpoints` | List all API endpoints from a Swagger spec |

## Generated Code Example

### Input (Swagger)
```json
{
  "paths": {
    "/pet/{petId}": {
      "get": {
        "operationId": "getPetById",
        "parameters": [{ "name": "petId", "in": "path", "type": "integer" }],
        "responses": {
          "200": { "schema": { "$ref": "#/definitions/Pet" } }
        }
      }
    }
  }
}
```

### Output (TypeScript)
```typescript
// types.ts
export interface Pet {
  id?: number
  name: string
  status?: 'available' | 'pending' | 'sold'
}

// pet.ts
import request from '@/utils/request'
import type { Pet } from './types'

/** Find pet by ID */
export function getPetById(petId: number) {
  return request.get<Pet>(`/pet/${petId}`)
}
```

## Tech Stack

- TypeScript
- MCP SDK (@modelcontextprotocol/sdk)
- Zero runtime dependencies (only Node.js built-ins)

## License

MIT
