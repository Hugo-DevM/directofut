import Link from "next/link";
import type { ReactNode } from "react";

import { Panel } from "@/components/dashboard/ui";

import { AuthSidePanel } from "./auth-side-panel";

export function AuthShell({
  title,
  description,
  children,
  footer,
  maxWidth = "max-w-md",
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: string;
}) {
  return (
    <div className="grid min-h-screen bg-surface lg:grid-cols-2">
      <main className="flex flex-col items-center justify-center gap-8 px-6 py-16">
        <Link
          href="/"
          className="font-display text-2xl leading-none font-extrabold tracking-tight text-forest uppercase"
        >
          directofut
        </Link>

        <div className={`flex w-full flex-col gap-6 ${maxWidth}`}>
          <Panel className="flex flex-col gap-6">
            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-forest uppercase">
                {title}
              </h1>
              {description ? (
                <p className="mt-1 text-sm text-zinc-600">{description}</p>
              ) : null}
            </div>
            {children}
          </Panel>

          {footer ? (
            <p className="text-center text-sm text-zinc-600">{footer}</p>
          ) : null}
        </div>
      </main>

      <AuthSidePanel />
    </div>
  );
}
