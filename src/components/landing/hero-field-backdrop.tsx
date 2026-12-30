export function HeroFieldBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 hidden overflow-hidden lg:block"
    >
      <div className="absolute top-1/2 left-[64%] h-[72vmin] w-[72vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-zinc-300" />
      <div className="absolute top-1/2 left-[64%] h-[16vmin] w-[16vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border border-zinc-300" />
      <div className="absolute top-0 left-[64%] h-full w-px bg-zinc-300" />
    </div>
  );
}
