import { defineUnlistedScript } from "wxt/utils/define-unlisted-script";

import { serializePage } from "./serialize-page.ts";

export default defineUnlistedScript({ main: () => serializePage(document) });
