import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { BRAND_NAME } from "@/lib/brand";

/** Header and page width shared by the public "what is inside" pages. */
export function CatalogueFrame({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  // These pages are opened from the very bottom of the welcome page.
  // The braces matter: newer browsers return a promise from scrollTo, and React
  // would take it for a clean-up function.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto w-full max-w-7xl px-5 pb-16 sm:px-8">
        <header className="flex items-center justify-between gap-4 py-4">
          <Link
            to="/"
            className="flex items-center gap-3 rounded focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--color-ring)"
          >
            <BrandLogo size={36} />
            <span className="font-display text-lg font-bold">{BRAND_NAME}</span>
          </Link>
          {!loading && (
            <Link
              to={user ? "/" : "/login"}
              className="inline-flex min-h-11 items-center rounded font-semibold underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-(--color-ring)"
            >
              {user ? "Home" : "Sign in"}
            </Link>
          )}
        </header>
        <main className="pt-4">{children}</main>
      </div>
    </div>
  );
}

export function CatalogueLoading() {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">Counting what is inside</span>
      <Skeleton className="h-10 w-72" />
      <Skeleton className="h-6 w-full max-w-xl" />
      <div className="grid gap-4 pt-4 lg:grid-cols-2">
        <Skeleton className="h-96 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    </div>
  );
}

export function CatalogueError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="max-w-lg py-10">
      <h1 className="text-2xl font-bold">The list did not load</h1>
      <p className="mt-2 text-(--color-muted-foreground)">Check your internet connection, then try again.</p>
      <Button className="mt-5" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
