
"use client";

import { AuthTabs } from "@/components/auth/auth-tabs";
import { AnimatedAuthLayout } from "@/components/auth/animated-auth-layout";

export default function SignupPage() {
  return (
    <AnimatedAuthLayout>
      <AuthTabs defaultMode="signup" />
    </AnimatedAuthLayout>
  );
}
