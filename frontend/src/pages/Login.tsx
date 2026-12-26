import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";
import { humanError } from "@/lib/api";

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) {
    const redirect = (location.state as { from?: string } | null)?.from ?? "/";
    return <Navigate to={redirect} replace />;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim().toLowerCase(), password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(humanError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Sign in"
      description="Use your school-issued email and password."
    >
        <form onSubmit={handleSubmit}>
          <div className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teacher@yourschool.edu"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error && (
              <div className="rounded-md border border-(--color-destructive) bg-[color-mix(in_oklab,var(--color-destructive)_10%,transparent)] px-3 py-2 text-sm text-(--color-destructive)">
                {error}
              </div>
            )}
          </div>
          <div className="mt-7 flex flex-col gap-5">
            <Button type="submit" disabled={submitting} size="xl" className="w-full">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? "Signing in..." : "Sign in"}
            </Button>
            <div className="space-y-1.5 text-[0.95rem] text-(--color-muted-foreground)">
              <p>
                Self-learner?{" "}
                <a
                  href="/signup-individual"
                  className="font-semibold text-(--color-primary) underline-offset-4 hover:underline"
                >
                  Create a learning account
                </a>
              </p>
              <p>
                New school?{" "}
                <a
                  href="/signup-school"
                  className="font-semibold text-(--color-primary) underline-offset-4 hover:underline"
                >
                  Onboard your school
                </a>
              </p>
              <p>
                Parent / guardian?{" "}
                <a
                  href="/signup-parent"
                  className="font-semibold text-(--color-primary) underline-offset-4 hover:underline"
                >
                  Sign up with an invite code
                </a>
              </p>
              <p>Trouble signing in? Contact your school administrator.</p>
            </div>
          </div>
        </form>
    </AuthLayout>
  );
}
