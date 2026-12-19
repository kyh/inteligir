import { workspaceContract } from "@repo/contract/rpc/workspace-contract";
import { TAGGED_ROWS } from "@repo/service/workspace/workspace-tools";
import { getProcedureContractOrThrow } from "@orpc/contract";
import { z } from "zod";

export const OP_ID = "opId";

const jsonSchemaSchema = z.looseObject({
  properties: z
    .record(z.string(), z.looseObject({ description: z.string().optional() }))
    .optional(),
  required: z.array(z.string()).optional(),
});

export interface CommandTool {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly path: readonly string[];
  readonly input: z.ZodObject;
  readonly properties: Readonly<Record<string, InputProperty>>;
  readonly required: readonly string[];
  readonly writes: boolean;
}

const propertySchema = z.looseObject({
  anyOf: z.array(z.looseObject({ type: z.string().optional() })).optional(),
  description: z.string().optional(),
  type: z.union([z.string(), z.array(z.string())]).optional(),
});

export type InputProperty = z.infer<typeof propertySchema>;

const inputOf = (path: readonly string[]) => {
  const [schema = z.strictObject({})] =
    getProcedureContractOrThrow(workspaceContract, path)["~orpc"].inputSchemas ?? [];

  return schema instanceof z.ZodObject ? schema : null;
};

const toolOf = (path: readonly string[], name: string, title: string, description: string) => {
  const input = inputOf(path);

  if (input === null) {
    return [] satisfies CommandTool[];
  }

  const json = jsonSchemaSchema.parse(z.toJSONSchema(input, { io: "input" }));
  const { [OP_ID]: _opId, ...rest } = json.properties ?? {};

  const properties = Object.fromEntries(
    Object.entries(rest).map(([key, property]) => [key, propertySchema.parse(property)]),
  );

  return [
    {
      description,
      input,
      name,
      path: ["workspace", ...path],
      properties,
      required: (json.required ?? []).filter((key) => key !== OP_ID),
      title,
      writes: Object.hasOwn(input.shape, OP_ID),
    },
  ] satisfies CommandTool[];
};

export const COMMAND_TOOLS: readonly CommandTool[] = TAGGED_ROWS.flatMap(({ path, tool }) =>
  tool.name === undefined
    ? []
    : toolOf(path, tool.name, tool.title ?? tool.name, tool.description ?? ""),
).toSorted((left, right) => left.name.localeCompare(right.name));
