import { S, b, h, x } from "./eve42.mjs";
import n from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
createRequire(import.meta.url);
const s = fileURLToPath(import.meta.url);
n.dirname(s);
var c = h((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.getMachineId = void 0;
	var i = (S(), b(x));
	async function a() {
		i.diag.debug(`could not read machine-id: unsupported platform`);
	}
	t.getMachineId = a;
})();
export { c };
