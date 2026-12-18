import { redirect } from "next/navigation";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; onboarding?: string }>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  if (params.role === "DOCTOR" || params.role === "PARTNER") {
    query.set("role", params.role);
  }
  if (params.onboarding === "true") {
    query.set("onboarding", "true");
  }
  const qs = query.toString();
  redirect(qs ? `/?${qs}` : "/");
}
