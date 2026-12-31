import Link from "next/link";

export default function RegistroPage() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center gap-8 px-6 py-16 text-center">
      <div>
        <h1 className="font-display text-3xl text-[var(--color-forest)]">
          Crea tu cuenta
        </h1>
        <p className="mt-2 text-[var(--foreground)]/70">
          Elige cómo vas a usar DirectoFut.
        </p>
      </div>

      <div className="grid w-full gap-4 sm:grid-cols-2">
        <Link
          href="/registro/organizador"
          className="rounded-2xl border border-black/10 bg-[var(--color-surface)] p-6 text-left transition hover:border-[var(--color-grass)]"
        >
          <h2 className="font-display text-xl text-[var(--color-forest)]">
            Soy organizador
          </h2>
          <p className="mt-2 text-sm text-[var(--foreground)]/70">
            Administro una liga o torneo: categorías, calendario, resultados
            e inscripciones.
          </p>
        </Link>

        <Link
          href="/registro/equipo"
          className="rounded-2xl border border-black/10 bg-[var(--color-surface)] p-6 text-left transition hover:border-[var(--color-grass)]"
        >
          <h2 className="font-display text-xl text-[var(--color-forest)]">
            Soy capitán de equipo
          </h2>
          <p className="mt-2 text-sm text-[var(--foreground)]/70">
            Registro a mi equipo, inscribo jugadores y sigo mis partidos en
            los torneos a los que me inscriba.
          </p>
        </Link>
      </div>

      <p className="text-sm text-[var(--foreground)]/60">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="underline">
          Inicia sesión
        </Link>
      </p>
    </main>
  );
}
