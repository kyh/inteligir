/**
* Creates meta plugins that control how a procedure/contract is exposed on MCP servers,
* such as `mcp.tool(...)` for its tool definition.
*
* @see {@link https://orpc.dev/docs/integrations/mcp#tool-meta | MCP Integration - Tool Meta}
*/
const mcp = { tool: (incoming) => ({
	name: "~mcp/tool",
	init(meta) {
		const existing = meta["~mcp/tool"];
		const merged = {
			...existing,
			...incoming
		};
		if (existing?.annotations && incoming.annotations) merged.annotations = {
			...existing.annotations,
			...incoming.annotations
		};
		return {
			...meta,
			"~mcp/tool": merged
		};
	}
}) };
/**
* Reads the [MCP Tool](https://modelcontextprotocol.io/specification/latest/server/tools) options
* attached to a procedure/contract by `mcp.tool`.
*
* @see {@link https://orpc.dev/docs/integrations/mcp#tool-meta | MCP Integration - Tool Meta}
*/
function getMcpToolMeta(procedureOrLazy) {
	return procedureOrLazy["~orpc"].meta["~mcp/tool"];
}
export { getMcpToolMeta, mcp };
