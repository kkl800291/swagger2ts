// ==================== OpenAPI / Swagger Types ====================

export interface OpenAPISpec {
  openapi?: string;
  swagger?: string;
  info: { title: string; version: string; description?: string };
  basePath?: string;
  servers?: { url: string }[];
  paths: Record<string, PathItem>;
  definitions?: Record<string, SchemaObject>;
  components?: { schemas?: Record<string, SchemaObject> };
}

export interface PathItem {
  get?: OperationObject;
  post?: OperationObject;
  put?: OperationObject;
  delete?: OperationObject;
  patch?: OperationObject;
}

export interface OperationObject {
  operationId?: string;
  summary?: string;
  description?: string;
  tags?: string[];
  parameters?: ParameterObject[];
  requestBody?: RequestBodyObject;
  responses?: Record<string, ResponseObject>;
}

export interface ParameterObject {
  name: string;
  in: "query" | "path" | "header" | "body";
  required?: boolean;
  type?: string;
  format?: string;
  schema?: SchemaObject;
  description?: string;
}

export interface RequestBodyObject {
  required?: boolean;
  content?: Record<string, { schema: SchemaObject }>;
  schema?: SchemaObject; // Swagger 2.0
}

export interface ResponseObject {
  description?: string;
  content?: Record<string, { schema: SchemaObject }>;
  schema?: SchemaObject; // Swagger 2.0
}

export interface SchemaObject {
  type?: string;
  format?: string;
  $ref?: string;
  properties?: Record<string, SchemaObject>;
  required?: string[];
  items?: SchemaObject;
  enum?: (string | number)[];
  description?: string;
  allOf?: SchemaObject[];
  oneOf?: SchemaObject[];
  anyOf?: SchemaObject[];
  additionalProperties?: boolean | SchemaObject;
}

// ==================== Generator Output Types ====================

export interface ParsedEndpoint {
  method: string;
  path: string;
  operationId: string;
  summary: string;
  tag: string;
  pathParams: ParsedParam[];
  queryParams: ParsedParam[];
  bodyType: string | null;
  responseType: string;
}

export interface ParsedParam {
  name: string;
  type: string;
  required: boolean;
  description: string;
}

export interface GeneratorOptions {
  /** Request function import path */
  requestImport: string;
  /** Whether to generate individual files per tag/module */
  splitByTag: boolean;
  /** Base path prefix */
  basePath: string;
}

export const DEFAULT_OPTIONS: GeneratorOptions = {
  requestImport: "@/utils/request",
  splitByTag: true,
  basePath: "",
};
