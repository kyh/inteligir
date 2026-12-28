import { eveChannel, localDev, placeholderAuth, vercelOidc } from "./eve118.mjs";
function createDefaultEveChannel() {
	return eveChannel({ auth: [
		vercelOidc(),
		localDev(),
		placeholderAuth()
	] });
}
export { createDefaultEveChannel };
