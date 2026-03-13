import { redirect } from "next/navigation";

export default function LegacyChangePasswordPage() {
  redirect("/auth/change-password");
}
