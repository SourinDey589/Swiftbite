
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createUserWithEmailAndPassword, type User as FirebaseUserType } from "firebase/auth"; // Renamed to avoid conflict
import { auth } from "@/lib/firebase-config";
import { AuthForm } from "@/components/auth/auth-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Utensils } from "lucide-react";
import { createUserDocument } from "@/data/db"; // Import the new function
import type { User } from "@/types"; // Import our User type
import { useToast } from "@/hooks/use-toast"; // Import useToast

export default function SignupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast(); // Initialize toast

  const handleSignup = async (values: { email: string; password: string }) => {
    setLoading(true);
    setError(null);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      const firebaseUser = userCredential.user;

      // Prepare user data for Firestore
      const newUserForDb: User = {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName, // This will likely be null initially
        createdAt: new Date(), // Current date for createdAt
      };

      try {
        await createUserDocument(newUserForDb); // Save user to Firestore
        toast({
          title: "Signup Successful!",
          description: "Your account has been created and your user profile saved.",
          variant: "default",
        });
      } catch (dbError: any) {
        console.error("Firestore User Creation Error (after auth success):", dbError);
        // Set an error message for the form, or handle this in a way that informs the user
        // their account is made but profile saving failed.
        setError(`Authentication successful, but failed to save user data: ${dbError.message}. Please contact support.`);
        toast({
          title: "Profile Save Failed",
          description: `Your account was created, but we couldn't save your profile. Error: ${dbError.message}`,
          variant: "destructive",
        });
        // Optionally, you might want to not redirect or handle this differently
        // For now, we'll let it proceed to redirect but the error will be shown.
      }

      router.push("/"); // Redirect to home or dashboard after signup
    } catch (e: any) { // This catches errors from createUserWithEmailAndPassword
      console.error("Detailed Signup Error Object (Auth Failure):", e);
      const errorCode = e.code || "UNKNOWN_AUTH_CODE";
      const errorMessage = e.message || "An unexpected error occurred during sign up.";
      console.error("Signup Auth Error Code:", errorCode);
      console.error("Signup Auth Error Message:", errorMessage);
      setError(`Signup Failed: ${errorMessage}`); // Display a more user-friendly message
      toast({
        title: "Signup Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container flex min-h-[calc(100vh-8rem)] items-center justify-center py-12">
      <Card className="w-full max-w-md shadow-xl">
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
    </div>
  );
}
