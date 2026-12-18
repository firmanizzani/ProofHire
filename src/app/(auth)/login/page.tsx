import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <AuthShell headline="Selamat datang kembali.">
      <LoginForm />
    </AuthShell>
  );
}
