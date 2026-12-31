import Link from "next/link";

export default function RevisaTuCorreoPage() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <h1 className="font-display text-2xl text-[var(--color-forest)]">
        Revisa tu correo
      </h1>
      <p className="text-[var(--foreground)]/70">
        Te enviamos un enlace de confirmación. Ábrelo y después inicia
        sesión para terminar de crear tu cuenta.
      </p>
      <Link href="/login" className="underline">
        Ir a iniciar sesión
      </Link>
    </main>
  );
}
