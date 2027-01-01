import Link from "next/link";

import { AuthShell } from "@/components/auth/auth-shell";
import { LINK_SUBTLE } from "@/components/dashboard/ui";

export default function RevisaTuCorreoPage() {
  return (
    <AuthShell title="Revisa tu correo">
      <p className="text-sm text-zinc-600">
        Te enviamos un enlace de confirmación. Ábrelo y después inicia
        sesión para terminar de crear tu cuenta.
      </p>
      <Link href="/login" className={`w-fit ${LINK_SUBTLE}`}>
        Ir a iniciar sesión
      </Link>
    </AuthShell>
  );
}
