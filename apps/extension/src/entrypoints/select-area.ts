import { defineUnlistedScript } from "wxt/utils/define-unlisted-script";

import { selectArea } from "../capture/select-area.ts";

export default defineUnlistedScript({ main: async () => await selectArea(document, window) });
