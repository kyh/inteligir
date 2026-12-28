import Link from "next/link";
import { buttonVariants } from "@repo/ui/components/button";

const NotFound = () => (
  <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-8 text-center">
    <div className="space-y-2">
      <p className="text-muted-foreground text-sm">404</p>
      <h1 className="text-xl font-medium">Page not found</h1>
      <p className="text-muted-foreground text-sm">
        The page you&apos;re looking for doesn&apos;t exist or has moved.
      </p>
    </div>
    <Link href="/" className={buttonVariants()}>
      Back home
    </Link>
  </main>
);

export default NotFound;
