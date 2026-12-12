"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/features/auth/auth.store";
import { validateNewPassword, MAX_PASSWORD_LENGTH } from "@/features/user/user.helpers";
import { toast } from "@/hooks/useToast";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

type SetPasswordPageProps = {
  /** SETUP: invite email link. RESET: super admin's "Reset link". Same form and API. */
  kind?: "SETUP" | "RESET";
};

/** /setup-password?token=… and /reset-password?token=… — no login needed. */
export default function SetPasswordPage({ kind = "SETUP" }: SetPasswordPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setPassword, loading } = useAuthStore();
  const token = searchParams.get("token");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  /** Link problems from the API ("expired", "not valid any more"). */
  const [linkError, setLinkError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;

    const next: typeof errors = {};
    const pwError = validateNewPassword(newPassword);
    if (pwError) next.password = pwError;
    if (confirmPassword !== newPassword) next.confirm = "Passwords don't match";
    setErrors(next);
    if (Object.keys(next).length) return;

    const res = await setPassword({ token, password: newPassword });
    if (res.success) {
      toast({ title: "Password saved. Please log in." });
      router.push(res.email ? `/login?email=${encodeURIComponent(res.email)}` : "/login");
    } else {
      setLinkError(res.message);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md border-0 shadow-lg">
        <CardContent className="flex flex-col items-center px-8 pb-10 pt-10">
          <div className="mb-8 text-center">
            <h1 className="mb-2 text-2xl font-bold text-gray-900">
              {kind === "SETUP" ? "Set your password" : "Reset your password"}
            </h1>
            <p className="text-sm text-muted-foreground">
              8 to 72 characters, with at least 1 letter and 1 number.
            </p>
          </div>

          {!token ? (
            <p role="alert" className="w-full rounded-lg bg-[#FDE5E5] px-3 py-2 text-center text-sm text-[#A12A2A]">
              This link is not valid any more. Ask a super admin for a new one.
            </p>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="w-full space-y-4">
              {linkError && (
                <p role="alert" className="rounded-lg bg-[#FDE5E5] px-3 py-2 text-sm text-[#A12A2A]">
                  {linkError}
                </p>
              )}

              <div className="space-y-2">
                <Label htmlFor="password">New password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  maxLength={MAX_PASSWORD_LENGTH}
                  placeholder="Enter new password"
                  value={newPassword}
                  aria-invalid={!!errors.password}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setErrors((x) => ({ ...x, password: undefined }));
                    setLinkError("");
                  }}
                />
                {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  maxLength={MAX_PASSWORD_LENGTH}
                  placeholder="Type it again"
                  value={confirmPassword}
                  aria-invalid={!!errors.confirm}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setErrors((x) => ({ ...x, confirm: undefined }));
                  }}
                />
                {errors.confirm && <p className="text-xs text-destructive">{errors.confirm}</p>}
              </div>

              <Button disabled={loading} type="submit" className="h-11 w-full cursor-pointer">
                {loading ? "Saving..." : "Save password"}
              </Button>
            </form>
          )}

          <Link href="/login" className="mt-5 text-sm text-muted-foreground hover:text-foreground">
            Back to log in
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
