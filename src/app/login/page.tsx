
"use client";

import { AuthTabs } from "@/components/auth/auth-tabs";
import { AnimatedAuthLayout } from "@/components/auth/animated-auth-layout";

export default function LoginPage() {
  return (
    <AnimatedAuthLayout>
      <AuthTabs defaultMode="login" />
    </AnimatedAuthLayout>
  );
}
