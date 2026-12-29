import { SidebarInset, SidebarProvider, SidebarTrigger } from "@repo/ui/components/ui/sidebar";

import { AppSidebar } from "./_components/app-sidebar.tsx";

const Layout = (props: LayoutProps<"/">) => (
  <SidebarProvider persist={false}>
    <AppSidebar />
    <SidebarInset className="max-md:ml-2!">
      <div className="flex h-12 shrink-0 items-center px-1.5">
        <SidebarTrigger />
      </div>
      {props.children}
    </SidebarInset>
  </SidebarProvider>
);

export default Layout;
