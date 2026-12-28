import { Sidebar } from "./_components/sidebar.tsx";

const Layout = (props: LayoutProps<"/">) => (
  <div className="flex min-h-dvh">
    <Sidebar />
    {props.children}
  </div>
);

export default Layout;
