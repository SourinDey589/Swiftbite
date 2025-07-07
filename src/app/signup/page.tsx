
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase-config";
import { AuthForm } from "@/components/auth/auth-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Utensils } from "lucide-react";
import { createUserDocument } from "@/data/db";
import type { User } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { AnimatedAuthLayout } from "@/components/auth/animated-auth-layout";

// Matches the updated AuthFormValues which includes optional fullName and phone
interface SignupFormValues {
  email: string;
  password: string;
  fullName?: string;
  phone?: string;
}

export default function SignupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const handleSignup = async (values: SignupFormValues) => {
    setLoading(true);
    setError(null);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      const firebaseUser = userCredential.user;

      const newUserForDb: User = {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName, // Firebase Auth displayName, might be null
        fullName: values.fullName || "", // From form
        phone: values.phone || "",     // From form
        createdAt: new Date(),
        role: 'customer', // Default new users are customers
      };

      try {
        await createUserDocument(newUserForDb);
        toast({
          title: "Signup Successful!",
          description: "Your account has been created. Welcome aboard!",
          variant: "default",
        });
      } catch (dbError: any) {
        console.error("Firestore User Creation Error (after auth success):", dbError);
        setError(`Authentication successful, but failed to save user data: ${dbError.message}. Please contact support.`);
        toast({
          title: "Profile Save Failed",
          description: `Your account was created, but we couldn't save your profile. Error: ${dbError.message}`,
          variant: "destructive",
        });
      }

      router.push("/");
    } catch (e: any) {
      console.error("Detailed Signup Error Object (Auth Failure):", e);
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

  return (
    <AnimatedAuthLayout>
      <Card 
        className="w-full max-w-md shadow-2xl bg-card/80 backdrop-blur-sm border-white/20 animate-fade-in-up"
        style={{ animationDelay: '300ms', animationFillMode: 'backwards' }}
      >
        <CardHeader className="text-center">
           <div className="flex justify-center mb-4">
            <Utensils className="h-12 w-12 text-primary" />
          </div>
          <CardTitle className="text-3xl font-bold font-headline">Join SwiftBites</CardTitle>
          <CardDescription>Create an account to start ordering delicious food.</CardDescription>
        </CardHeader>
        <CardContent>
          <AuthForm mode="signup" onSubmit={handleSignup} loading={loading} error={error} />
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Log in
            </Link>
          </p>
        </CardContent>
      </Card>
    </AnimatedAuthLayout>
  );
}
