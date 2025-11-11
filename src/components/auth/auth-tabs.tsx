
"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { useAuth as useFirebaseAuth } from "@/firebase";
import { getUserDocument, createUserDocument } from "@/data/db";
import { useToast } from "@/hooks/use-toast";
import type { User } from "@/types";

import { AuthForm, type AuthFormValues } from "./auth-form";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Image from "next/image";
import { Button } from "../ui/button";
import { Chrome, Facebook } from "lucide-react";
import { useFirestore } from "@/firebase";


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
  const auth = useFirebaseAuth();
  const firestore = useFirestore();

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

        // Step 2: Create the Firestore document directly from the client.
        const newUserForDb: User = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          fullName: values.fullName,
          phone: values.phone,
          createdAt: new Date(),
          role: 'customer',
        };
        await createUserDocument(firestore, newUserForDb);

        toast({
          title: "Welcome aboard!",
          description: "Your account has been created successfully.",
        });
        router.push("/");
      } else {
        // Login logic
        const userCredential = await signInWithEmailAndPassword(auth, values.email, values.password);
        const firebaseUser = userCredential.user;
        const firestoreUser = await getUserDocument(firestore, firebaseUser.uid);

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
      } else if (e.code === 'auth/invalid-credential' || e.code === 'auth/user-not-found') {
        setError("Invalid email or password. Please try again.");
      } else if (e.code === 'permission-denied') {
         setError("You do not have permission to perform this action. Please check Firestore rules.");
      } else {
        setError(e.message || `An error occurred during ${mode}. Please try again.`);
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
     <div className="flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 min-h-[calc(100vh-8rem)] bg-gray-50">
        <Card className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 shadow-2xl overflow-hidden">
            <div className="hidden lg:block relative">
                <Image
                src="https://images.pexels.com/photos/1099680/pexels-photo-1099680.jpeg"
                alt="A delicious-looking bowl of salad"
                layout="fill"
                objectFit="cover"
                className="z-0"
                priority
                data-ai-hint="leaf pattern background"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent z-10"/>
            </div>
            <div className="flex items-center justify-center p-8 sm:p-12">
                <div className="w-full max-w-md space-y-8">
                    <div>
                    <h1 className="text-4xl font-bold tracking-tight text-gray-700">Hello, Guyss!</h1>
                    </div>
                    <Tabs defaultValue={defaultMode} className="w-full" onValueChange={handleTabChange}>
                        <TabsList className="grid w-full grid-cols-2 bg-transparent p-0">
                        <TabsTrigger value="login" className="text-xl data-[state=active]:text-gray-800 data-[state=active]:shadow-none data-[state=inactive]:text-gray-400 data-[state=active]:border-b-2 data-[state=active]:border-gray-800 rounded-none">Login</TabsTrigger>
                        <TabsTrigger value="signup" className="text-xl data-[state=active]:text-gray-800 data-[state=active]:shadow-none data-[state=inactive]:text-gray-400 data-[state=active]:border-b-2 data-[state=active]:border-gray-800 rounded-none">SignUp</TabsTrigger>
                        </TabsList>
                        <TabsContent value="login" className="pt-8">
                        <AuthForm mode="login" onSubmit={handleAuthSubmit} loading={loading} error={error} />
                        </TabsContent>
                        <TabsContent value="signup" className="pt-8">
                            <AuthForm mode="signup" onSubmit={handleAuthSubmit} loading={loading} error={error} />
                        </TabsContent>
                    </Tabs>
                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-gray-300" />
                        </div>
                        <div className="relative flex justify-center text-sm">
                            <span className="bg-background px-2 text-gray-500">Or</span>
                        </div>
                    </div>
                    <div className="flex justify-center gap-4">
                        <Button variant="outline" className="rounded-full" size="icon"><Chrome className="h-5 w-5"/></Button>
                        <Button variant="outline" className="rounded-full" size="icon"><Facebook className="h-5 w-5"/></Button>
                    </div>
                </div>
            </div>
        </Card>
    </div>
  );
}
