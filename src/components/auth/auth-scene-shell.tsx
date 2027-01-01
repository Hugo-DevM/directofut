import Link from "next/link";
import type { ReactNode } from "react";

export function AuthSceneShell({
  scene,
  heading,
  subheading,
  children,
}: {
  scene: ReactNode;
  heading: string;
  subheading?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="grid min-h-screen grid-cols-1 gap-3 bg-white p-2 text-foreground [@media(min-width:901px)]:grid-cols-2">
      {scene}
      <div className="flex flex-col justify-center px-2 py-5 [@media(min-width:901px)]:px-20 [@media(min-width:901px)]:py-6">
        <div className="mx-auto flex w-full max-w-[480px] flex-col gap-3">
          <Link
            href="/"
            className="font-display text-2xl leading-none font-extrabold uppercase"
          >
            directofut
          </Link>
          <div className="flex flex-col gap-1.5">
            <h1 className="font-display text-[clamp(30px,3.6vw,48px)] leading-[0.96] font-extrabold tracking-[-0.025em] uppercase">
              {heading}
            </h1>
            {subheading ? <p className="text-zinc-700">{subheading}</p> : null}
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}
