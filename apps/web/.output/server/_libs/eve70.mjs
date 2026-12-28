import { o } from "./eve69.mjs";
import { S, b, h, p, x } from "./eve42.mjs";
import n from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
createRequire(import.meta.url);
const l = fileURLToPath(import.meta.url);
n.dirname(l);
var u = h((n) => {
	Object.defineProperty(n, "__esModule", { value: !0 }), n.getMachineId = void 0;
	var o$1 = p(`fs`), s = o(), c = (S(), b(x));
	async function l() {
		try {
			return (await o$1.promises.readFile(`/etc/hostid`, { encoding: `utf8` })).trim();
		} catch (e) {
			c.diag.debug(`error reading machine id: ${e}`);
		}
		try {
			return (await (0, s.execAsync)(`kenv -q smbios.system.uuid`)).stdout.trim();
		} catch (e) {
			c.diag.debug(`error reading machine id: ${e}`);
		}
	}
	n.getMachineId = l;
})();
export { u };
