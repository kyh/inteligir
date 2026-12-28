import { createBundledRuntimeCompiledArtifactsSource, createDiskRuntimeCompiledArtifactsSource, readBundledCompiledArtifacts } from "./eve29.mjs";
function resolveNitroCompiledArtifactsSource(e) {
	if (e.kind === `development`) {
		if (e.inProcess !== void 0) {
			let t = e.inProcess.getAgent().compiled;
			if (t?.compiledArtifactsSource === void 0) throw Error(`In-process development agent is missing a compiled runtime bundle.`);
			return t.compiledArtifactsSource;
		}
		return createDiskRuntimeCompiledArtifactsSource(e.appRoot, {
			moduleMapLoaderPath: e.moduleMapLoaderPath,
			sandboxAppRoot: e.appRoot
		});
	}
	if (readBundledCompiledArtifacts() !== null) return createBundledRuntimeCompiledArtifactsSource(e.sandboxScope);
	throw Error(`eve Nitro production requires bundled artifacts.`);
}
export { resolveNitroCompiledArtifactsSource };
