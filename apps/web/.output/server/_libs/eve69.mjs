import { h, p } from "./eve42.mjs";
import n from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
createRequire(import.meta.url);
const a = fileURLToPath(import.meta.url);
n.dirname(a);
var o = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.execAsync = void 0;
	var n = p(`child_process`);
	e.execAsync = p(`util`).promisify(n.exec);
});
export { o };
