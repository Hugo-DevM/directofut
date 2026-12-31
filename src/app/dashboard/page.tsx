import { roleLabel } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: membership } = await supabase
    .from("organization_members")
    .select("role, organizations(name)")
    .eq("user_id", user!.id)
    .limit(1)
    .maybeSingle();

  const organization = membership?.organizations as unknown as {
    name: string;
  } | null;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-2xl text-[var(--color-forest)]">
        Hola, {(user?.user_metadata?.full_name as string | undefined) ?? "de nuevo"}
      </h1>
      <p className="text-[var(--foreground)]/70">
        Estás en <strong>{organization?.name}</strong> como{" "}
        {roleLabel(membership?.role ?? "")}.
      </p>
    </div>
  );
}
