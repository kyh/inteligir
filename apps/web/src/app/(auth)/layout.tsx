import type { Metadata } from "next";

import { Brand } from "#/components/brand.tsx";

export const metadata: Metadata = {
  title: "Sign in",
};

const Layout = (props: LayoutProps<"/">) => (
  <div className="flex min-h-dvh flex-col p-2">
    <header>
      <Brand href="/" />
    </header>
    <div className="flex flex-1 flex-col items-center justify-center p-6">{props.children}</div>
  </div>
);

export default Layout;
