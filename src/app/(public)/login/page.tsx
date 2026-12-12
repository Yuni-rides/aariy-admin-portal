import { Suspense } from "react";
import LoginPage from "@/features/auth/components/LoginPage";

export default function Page() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading...</div>}>
      <LoginPage />
    </Suspense>
  );
}
