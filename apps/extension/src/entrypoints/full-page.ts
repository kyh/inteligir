import { defineUnlistedScript } from "wxt/utils/define-unlisted-script";

import { copyFullPage } from "#/capture/full-page.ts";

export default defineUnlistedScript({ main: async () => await copyFullPage() });
