import Link from "next/link";

import { createClient } from "@/lib/supabase/server";

export async function PublicNav() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let accountHref: string | null = null;
  if (user) {
    const { data: membership } = await supabase
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle();
    accountHref = membership ? "/dashboard" : "/mi-equipo";
  }

  return (
    <header className="flex items-center justify-between gap-4 bg-white px-4 py-3.5 sm:px-11 sm:py-5">
      <Link href="/" className="font-display text-[25px] leading-none font-extrabold uppercase sm:text-[30px]">
        directofut
      </Link>
      <nav aria-label="Principal" className="flex items-center gap-4 font-bold sm:gap-6.5">
        <Link href="/torneos" className="hidden sm:inline">
          Torneos
        </Link>
        {accountHref ? (
          <Link href={accountHref}>Mi panel</Link>
        ) : (
          <>
            <Link href="/login">Entrar</Link>
            <Link
              href="/registro/organizador"
              className="hidden min-h-[44px] items-center justify-center rounded-full bg-zinc-950 px-[18px] text-base font-extrabold text-white hover:bg-forest sm:inline-flex"
            >
              Registrar mi liga
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
