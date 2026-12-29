import Link from "next/link";
import { Button } from "@repo/ui/components/ui/button";

const NotFound = () => (
  <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-8 text-center">
    <div className="space-y-2">
      <p className="text-muted-foreground">404</p>
      <h1 className="text-title text-strong">Page not found</h1>
      <p className="text-muted-foreground">
        The page you&apos;re looking for doesn&apos;t exist or has moved.
      </p>
    </div>
    <Button render={<Link href="/" />}>Back home</Button>
  </main>
);

export default NotFound;
