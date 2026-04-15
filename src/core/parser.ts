import type {
  OpenAPISpec,
  SchemaObject,
  OperationObject,
  ParsedEndpoint,
  ParsedParam,
} from "./types.js";

export class SwaggerParser {
  private spec: OpenAPISpec;
  private schemas: Record<string, SchemaObject>;
  private basePath: string;

  constructor(spec: OpenAPISpec) {
    this.spec = spec;
    this.basePath = spec.basePath || spec.servers?.[0]?.url || "";
    // Swagger 2.0 uses definitions, OpenAPI 3.0 uses components.schemas
    this.schemas = spec.definitions || spec.components?.schemas || {};
  }

  /** Check if this is OpenAPI 3.x */
  isV3(): boolean {
    return !!this.spec.openapi;
  }

  /** Get all schema definitions */
  getSchemas(): Record<string, SchemaObject> {
    return this.schemas;
  }

  /** Get API info */
  getInfo() {
    return this.spec.info;
  }

  /** Parse all endpoints */
  parseEndpoints(): ParsedEndpoint[] {
    const endpoints: ParsedEndpoint[] = [];
    const methods = ["get", "post", "put", "delete", "patch"] as const;

    for (const [path, pathItem] of Object.entries(this.spec.paths)) {
      for (const method of methods) {
        const operation = pathItem[method] as OperationObject | undefined;
        if (!operation) continue;

        const endpoint = this.parseOperation(method, path, operation);
        endpoints.push(endpoint);
      }
    }

    return endpoints;
  }

  /** Parse a single operation */
  private parseOperation(
    method: string,
    path: string,
    op: OperationObject
  ): ParsedEndpoint {
    const operationId =
      op.operationId || this.generateOperationId(method, path);
    const tag = op.tags?.[0] || "default";

    // Parse parameters
    const pathParams: ParsedParam[] = [];
    const queryParams: ParsedParam[] = [];
    let bodyType: string | null = null;

    if (op.parameters) {
      for (const param of op.parameters) {
        const parsed: ParsedParam = {
          name: param.name,
          type: this.resolveParamType(param.schema || { type: param.type }),
          required: param.required || false,
          description: param.description || "",
        };

        if (param.in === "path") {
          parsed.required = true;
          pathParams.push(parsed);
        } else if (param.in === "query") {
          queryParams.push(parsed);
        } else if (param.in === "body" && param.schema) {
          // Swagger 2.0 body param
          bodyType = this.resolveType(param.schema);
        }
      }
    }

    // OpenAPI 3.0 requestBody
    if (op.requestBody) {
      const content = op.requestBody.content;
      const schema =
        content?.["application/json"]?.schema || op.requestBody.schema;
      if (schema) {
        bodyType = this.resolveType(schema);
      }
    }

    // Response type
    const responseType = this.parseResponseType(op);

    return {
      method: method.toUpperCase(),
      path: this.basePath + path,
      operationId: this.sanitizeName(operationId),
      summary: op.summary || op.description || "",
      tag: this.sanitizeName(tag),
      pathParams,
      queryParams,
      bodyType,
      responseType,
    };
  }

  /** Parse response type from operation */
  private parseResponseType(op: OperationObject): string {
    const response = op.responses?.["200"] || op.responses?.["201"];
    if (!response) return "void";

    // OpenAPI 3.0
    if (response.content) {
      const schema = response.content["application/json"]?.schema;
      if (schema) return this.resolveType(schema);
    }
    // Swagger 2.0
    if (response.schema) {
      return this.resolveType(response.schema);
    }

    return "void";
  }

  /** Resolve a schema to a TypeScript type string */
  resolveType(schema: SchemaObject): string {
    if (schema.$ref) {
      return this.resolveRefName(schema.$ref);
    }

    if (schema.allOf) {
      const types = schema.allOf.map((s) => this.resolveType(s));
      return types.join(" & ");
    }

    if (schema.oneOf || schema.anyOf) {
      const items = schema.oneOf || schema.anyOf || [];
      const types = items.map((s) => this.resolveType(s));
      return types.join(" | ");
    }

    if (schema.enum) {
      return schema.enum.map((v) => (typeof v === "string" ? `'${v}'` : v)).join(" | ");
    }

    switch (schema.type) {
      case "string":
        return "string";
      case "integer":
      case "number":
        return "number";
      case "boolean":
        return "boolean";
      case "array":
        if (schema.items) {
          return `${this.resolveType(schema.items)}[]`;
        }
        return "unknown[]";
      case "object": {
        if (schema.properties) {
          const props = Object.entries(schema.properties).map(
            ([key, val]) => {
              const optional = schema.required?.includes(key) ? "" : "?";
              return `${key}${optional}: ${this.resolveType(val)}`;
            }
          );
          return `{ ${props.join("; ")} }`;
        }
        if (schema.additionalProperties && typeof schema.additionalProperties !== "boolean") {
          return `Record<string, ${this.resolveType(schema.additionalProperties)}>`;
        }
        return "Record<string, unknown>";
      }
      default:
        return "unknown";
    }
  }

  /** Resolve parameter type */
  private resolveParamType(schema: SchemaObject): string {
    if (!schema.type && !schema.$ref) return "string";
    return this.resolveType(schema);
  }

  /** Extract type name from $ref */
  private resolveRefName(ref: string): string {
    // #/definitions/User or #/components/schemas/User
    const parts = ref.split("/");
    return this.sanitizeName(parts[parts.length - 1]);
  }

  /** Generate operationId from method + path */
  private generateOperationId(method: string, path: string): string {
    const parts = path
      .replace(/[{}]/g, "")
      .split("/")
      .filter(Boolean)
      .map((p, i) => (i === 0 ? p : p.charAt(0).toUpperCase() + p.slice(1)));
    return method + parts.join("");
  }

  /** Sanitize name for TypeScript identifier */
  private sanitizeName(name: string): string {
    return name
      .replace(/[^a-zA-Z0-9_]/g, "_")
      .replace(/^(\d)/, "_$1")
      .replace(/_+/g, "_")
      .replace(/_$/, "");
  }
}
