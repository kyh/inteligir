import { S, b, h, p, x } from "./eve42.mjs";
import n from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
createRequire(import.meta.url);
const c = fileURLToPath(import.meta.url);
n.dirname(c);
var l = h((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.getMachineId = void 0;
	var a = p(`fs`), o = (S(), b(x));
	async function s() {
		for (let e of [`/etc/machine-id`, `/var/lib/dbus/machine-id`]) try {
			return (await a.promises.readFile(e, { encoding: `utf8` })).trim();
		} catch (e) {
			o.diag.debug(`error reading machine id: ${e}`);
		}
	}
	t.getMachineId = s;
})();
export { l };
