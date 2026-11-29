import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { RegisterForm } from "@/components/auth/RegisterForm";

export default async function RegisterPage() {
  const session = await auth();
  // Public sign-up only. Signed-in admins add people from the Team page ("Add person").
  if (session?.user) redirect(session.user.role === "ADMIN" ? "/users?add=1" : "/");
  return <RegisterForm />;
}
