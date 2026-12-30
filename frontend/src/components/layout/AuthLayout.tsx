import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import { TargetScene } from "@/components/TargetScene";
import { clusterArrows } from "@/lib/arrows";
import { BRAND_NAME } from "@/lib/brand";

/** Sign-in and sign-up: the form on the left, the field and target beside it. */
export function AuthLayout({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-(--color-background) lg:grid-cols-2">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Link
          to="/"
          className="flex items-center gap-2.5 self-start rounded-lg focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--color-ring)"
        >
          <BrandLogo size={40} />
          <span className="font-display text-xl font-bold">{BRAND_NAME}</span>
        </Link>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          <h1 className="text-4xl font-extrabold leading-tight">{title}</h1>
          <p className="mt-2 text-lg leading-snug text-(--color-muted-foreground)">{description}</p>
          <div className="mt-8">{children}</div>
        </main>
      </div>
      <aside className="sticky top-0 isolate hidden h-screen overflow-hidden bg-(--color-field) p-12 text-white lg:block">
        <p className="max-w-md font-display text-5xl font-extrabold leading-[1.12]">
          Every quiz is another arrow.
        </p>
        <TargetScene
          arrows={clusterArrows(1)}
          className="absolute -bottom-[12%] -right-[12%] -z-10 w-[88%] max-w-[46rem]"
        />
      </aside>
    </div>
  );
}
