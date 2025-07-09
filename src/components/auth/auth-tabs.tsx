"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase-config";
import { getUserDocument } from "@/data/db";
import { useToast } from "@/hooks/use-toast";
import { createUserProfile } from "@/ai/flows/create-user-profile";

import { AuthForm, type AuthFormValues } from "./auth-form";
import { AnimatedAuthLayout } from "./animated-auth-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface AuthTabsProps {
    defaultMode: "login" | "signup";
}

export function AuthTabs({ defaultMode }: AuthTabsProps) {
  const [mode, setMode] = useState(defaultMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const handleAuthSubmit = async (values: AuthFormValues) => {
    setLoading(true);
    setError(null);
    try {
      if (mode === 'signup') {
        if (!values.fullName || !values.phone) {
          throw new Error("Full name and phone are required for signup.");
        }
        // Step 1: Create user in Firebase Authentication
        const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
        const firebaseUser = userCredential.user;

        // Step 2: Call the secure server action to create the Firestore document
        await createUserProfile({
          uid: firebaseUser.uid,
          email: firebaseUser.email!,
          fullName: values.fullName,
          phone: values.phone,
        });

        toast({
          title: "Welcome aboard!",
          description: "Your account has been created successfully.",
        });
        router.push("/");
      } else {
        // Login logic
        const userCredential = await signInWithEmailAndPassword(auth, values.email, values.password);
        const firebaseUser = userCredential.user;
        const firestoreUser = await getUserDocument(firebaseUser.uid);

        let redirectUrl = searchParams.get("redirect") || "/";

        if (firestoreUser) {
          switch (firestoreUser.role) {
            case 'admin':
              redirectUrl = '/admin/dashboard';
              break;
            case 'agent':
              redirectUrl = '/agent/dashboard';
              break;
            case 'restaurant':
              redirectUrl = '/restaurant/dashboard';
              break;
            default:
              if (redirectUrl === "/login" || redirectUrl === "/signup") {
                redirectUrl = "/";
              }
              break;
          }
        }
        
        if (redirectUrl === "/login" || redirectUrl === "/signup") {
          redirectUrl = "/";
        }

        router.push(redirectUrl);
      }
    } catch (e: any) {
      console.error(`${mode} Error:`, e);
      if (e.code === 'auth/email-already-in-use') {
        setError("This email is already in use. Please log in.");
      } else if (e.code === 'auth/invalid-credential' || e.code === 'auth/wrong-password' || e.code === 'auth/user-not-found') {
        setError("Invalid email or password. Please try again.");
      } else {
        setError(`An error occurred during ${mode}. Please try again.`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (value: string) => {
    setError(null);
    setMode(value as "login" | "signup");
  }

  return (
    <AnimatedAuthLayout>
      <Tabs defaultValue={defaultMode} className="w-full max-w-md" onValueChange={handleTabChange}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="login">Log In</TabsTrigger>
          <TabsTrigger value="signup">Sign Up</TabsTrigger>
        </TabsList>
        <TabsContent value="login">
          <Card>
            <CardHeader className="text-center">
              <CardTitle>Welcome Back!</CardTitle>
              <CardDescription>Enter your credentials to access your account.</CardDescription>
            </CardHeader>
            <CardContent>
              <AuthForm mode="login" onSubmit={handleAuthSubmit} loading={loading} error={error} />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="signup">
          <Card>
            <CardHeader className="text-center">
              <CardTitle>Create an Account</CardTitle>
              <CardDescription>Join SwiftBites to start ordering delicious food today.</CardDescription>
            </CardHeader>
            <CardContent>
              <AuthForm mode="signup" onSubmit={handleAuthSubmit} loading={loading} error={error} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AnimatedAuthLayout>
  );
}
