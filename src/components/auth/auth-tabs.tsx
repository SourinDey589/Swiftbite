
"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase-config";
import { createUserDocument } from "@/data/db";
import type { User } from "@/types";
import { useToast } from "@/hooks/use-toast";

import { AuthForm } from "@/components/auth/auth-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Utensils } from "lucide-react";

interface AuthFormValues {
  email: string;
  password: string;
  fullName?: string;
  phone?: string;
}

interface AuthTabsProps {
  defaultMode: "login" | "signup";
}

export function AuthTabs({ defaultMode }: AuthTabsProps) {
  const [mode, setMode] = useState<"login" | "signup">(defaultMode);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (values: AuthFormValues) => {
    setLoading(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, values.email, values.password);
      const redirectUrl = searchParams.get("redirect") || "/";
      router.push(redirectUrl);
    } catch (e: any) {
      if (e.code === 'auth/invalid-credential') {
        setError("Invalid email or password. Please check your credentials and try again.");
      } else {
        setError("An unexpected error occurred during login. Please try again later.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (values: AuthFormValues) => {
    setLoading(true);
    setError(null);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      const firebaseUser = userCredential.user;

      const newUserForDb: User = {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        fullName: values.fullName || "",
        phone: values.phone || "",
        createdAt: new Date(),
        role: 'customer',
      };

      await createUserDocument(newUserForDb);
      toast({
        title: "Signup Successful!",
        description: "Your account has been created. Welcome aboard!",
        variant: "default",
      });
      router.push("/");
    } catch (e: any) {
      let userFriendlyError = "An unexpected error occurred during sign up.";
      if (e.code === 'auth/email-already-in-use') {
        userFriendlyError = "This email address is already registered. Please log in or use a different email.";
      } else if (e.code === 'auth/weak-password') {
        userFriendlyError = "The password is too weak. It must be at least 6 characters long.";
      } else if (e.code === 'auth/invalid-email') {
        userFriendlyError = "The email address is not valid. Please enter a valid email.";
      }
      setError(userFriendlyError);
    } finally {
      setLoading(false);
    }
  };
  
  const onTabChange = (newMode: string) => {
    setMode(newMode as "login" | "signup");
    setError(null); // Clear errors when switching tabs
  }

  return (
    <Card 
      className="w-full max-w-md shadow-2xl bg-card/80 backdrop-blur-sm border-white/20 animate-fade-in-up"
      style={{ animationDelay: '300ms', animationFillMode: 'backwards' }}
    >
      <CardHeader className="text-center">
        <div className="flex justify-center mb-4">
          <Utensils className="h-12 w-12 text-primary" />
        </div>
        <CardTitle className="text-3xl font-bold font-headline">
          {mode === 'login' ? 'Welcome Back!' : 'Join SwiftBites'}
        </CardTitle>
        <CardDescription>
          {mode === 'login' 
            ? 'Log in to continue your culinary journey.' 
            : 'Create an account to start ordering delicious food.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={mode} onValueChange={onTabChange} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Log In</TabsTrigger>
            <TabsTrigger value="signup">Sign Up</TabsTrigger>
          </TabsList>
          <TabsContent value="login" className="mt-6">
            <AuthForm mode="login" onSubmit={handleLogin} loading={loading} error={error} />
          </TabsContent>
          <TabsContent value="signup" className="mt-6">
            <AuthForm mode="signup" onSubmit={handleSignup} loading={loading} error={error} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
