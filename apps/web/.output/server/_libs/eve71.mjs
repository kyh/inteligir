import { o } from "./eve69.mjs";
import { S, b, h, x } from "./eve42.mjs";
import n from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
createRequire(import.meta.url);
const c = fileURLToPath(import.meta.url);
n.dirname(c);
var l = h((n) => {
	Object.defineProperty(n, "__esModule", { value: !0 }), n.getMachineId = void 0;
	var a = o(), o$1 = (S(), b(x));
	async function s() {
		try {
			let e = (await (0, a.execAsync)(`ioreg -rd1 -c "IOPlatformExpertDevice"`)).stdout.split(`
`).find((e) => e.includes(`IOPlatformUUID`));
			if (!e) return;
			let t = e.split(`" = "`);
			if (t.length === 2) return t[1].slice(0, -1);
		} catch (e) {
			o$1.diag.debug(`error reading machine id: ${e}`);
		}
	}
	n.getMachineId = s;
})();
export { l };
