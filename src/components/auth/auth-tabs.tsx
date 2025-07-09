"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useRouter, useSearchParams } from "next/navigation";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase-config";
import { getUserDocument } from "@/data/db";
import type { User } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { createUserProfile } from "@/ai/flows/create-user-profile";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { UtensilsCrossed, Soup, Pizza, Beef, Loader2, User as UserIcon, Mail, KeyRound, Phone } from "lucide-react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";


const loginSchema = z.object({
  email: z.string().email({ message: "Invalid email address." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
});

const signupSchema = z.object({
  fullName: z.string().min(2, { message: "Full name must be at least 2 characters." }),
  email: z.string().email({ message: "Invalid email address." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, { message: "Invalid phone number format (e.g., +1234567890)." }),
});

type LoginValues = z.infer<typeof loginSchema>;
type SignupValues = z.infer<typeof signupSchema>;

const TABS = {
  login: "Log In",
  signup: "Sign Up",
};

interface AuthTabsProps {
    defaultMode: "login" | "signup";
}

export function AuthTabs({ defaultMode }: AuthTabsProps) {
  const [activeTab, setActiveTab] = useState(defaultMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const loginForm = useForm<LoginValues>({
      resolver: zodResolver(loginSchema),
      defaultValues: { email: "", password: "" },
  });

  const signupForm = useForm<SignupValues>({
      resolver: zodResolver(signupSchema),
      defaultValues: { fullName: "", email: "", password: "", phone: "" },
  });

  const handleLogin = async (values: LoginValues) => {
      setLoading(true);
      setError(null);
      try {
        const userCredential = await signInWithEmailAndPassword(auth, values.email, values.password);
        const firebaseUser = userCredential.user;

        // Fetch the user document from Firestore to get their role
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
            case 'customer':
            default:
              // If a specific redirect was requested (e.g., /cart), use it.
              // Otherwise, if the redirect is the login page itself, go to the homepage.
              if (redirectUrl === "/login" || redirectUrl === "/signup") {
                redirectUrl = "/";
              }
              break;
          }
        }
        
        // Final fallback to prevent redirecting to the login page again.
        if (redirectUrl === "/login" || redirectUrl === "/signup") {
          redirectUrl = "/";
        }

        router.push(redirectUrl);

      } catch (e: any) {
        setError("Invalid email or password. Please try again.");
        console.error("Login Error:", e);
      } finally {
        setLoading(false);
      }
  };

  const handleSignup = async (values: SignupValues) => {
      setLoading(true);
      setError(null);
      try {
        // Step 1: Create user in Firebase Authentication
        const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
        const firebaseUser = userCredential.user;

        // Step 2: Call the secure Genkit flow to create the Firestore document
        await createUserProfile({
          uid: firebaseUser.uid,
          email: firebaseUser.email!, // email is guaranteed to exist on creation
          fullName: values.fullName,
          phone: values.phone,
        });

        toast({
          title: "Welcome aboard!",
          description: "Your account has been created successfully.",
        });
        router.push("/");
      } catch (e: any) {
         console.error("Signup Error:", e); // Log the full error for debugging
         if (e.code === 'auth/email-already-in-use') {
            setError("This email is already in use. Please log in.");
         } else {
            setError("An error occurred during signup. Please try again.");
         }
      } finally {
        setLoading(false);
      }
  };

  const formVariants = {
    hidden: { opacity: 0, x: activeTab === 'login' ? 50 : -50 },
    visible: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: activeTab === 'login' ? -50 : 50 },
  };

  const iconMap = {
    login: <UtensilsCrossed className="w-8 h-8 text-primary mb-4 animate-bounce" />,
    signup: <Soup className="w-8 h-8 text-primary mb-4 animate-pulse" />,
  };
  
  const onTabChange = (tab: 'login' | 'signup') => {
    setError(null);
    setActiveTab(tab);
    loginForm.reset();
    signupForm.reset();
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-accent via-primary to-secondary relative overflow-hidden">
      {/* Background food icons */}
      <div className="absolute w-full h-full top-0 left-0 z-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute top-[10%] left-[10%] opacity-20 text-primary-foreground"
          animate={{ y: [0, 20, 0], x: [0, 10, 0], rotate: [0, -5, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        >
          <Pizza className="w-24 h-24" />
        </motion.div>
         <motion.div
          className="absolute bottom-[15%] right-[5%] opacity-20 text-primary-foreground"
          animate={{ y: [0, -15, 0], x: [0, -5, 0], rotate: [0, 10, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        >
           <Beef className="w-32 h-32" />
        </motion.div>
        <motion.div
          className="absolute bottom-[5%] left-[20%] opacity-10 text-primary-foreground"
          animate={{ y: [0, -10, 0], rotate: [0, 5, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 4 }}
        >
           <Soup className="w-16 h-16" />
        </motion.div>
      </div>

      {/* Form Card */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: "backOut" }}
        className="z-10 bg-background/60 rounded-2xl shadow-xl p-8 w-full max-w-md backdrop-blur-md border border-primary/30"
      >
        <div className="flex justify-center mb-6 space-x-4">
          {Object.entries(TABS).map(([key, label]) => (
            <button
              key={key}
              onClick={() => onTabChange(key as 'login' | 'signup')}
              className={`px-4 py-2 text-sm font-semibold rounded-full transition-all duration-300 ${
                activeTab === key ? "bg-primary text-primary-foreground shadow-md" : "text-foreground hover:bg-primary/10"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={formVariants}
            transition={{ duration: 0.4, type: "tween" }}
          >
            <div className="flex justify-center">{iconMap[activeTab as keyof typeof iconMap]}</div>

            {activeTab === "login" ? (
              <Form {...loginForm}>
                <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-4">
                  <FormField control={loginForm.control} name="email" render={({ field }) => ( <FormItem><FormControl><div className="relative"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="Email" type="email" {...field} /></div></FormControl><FormMessage /></FormItem> )} />
                  <FormField control={loginForm.control} name="password" render={({ field }) => ( <FormItem><FormControl><div className="relative"><KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="Password" type="password" {...field} /></div></FormControl><FormMessage /></FormItem> )} />
                  {error && <p className="text-sm font-medium text-destructive text-center">{error}</p>}
                  <Button type="submit" className="w-full font-semibold" variant="secondary" disabled={loading}>
                     {loading ? <Loader2 className="animate-spin" /> : "Log In"}
                  </Button>
                </form>
              </Form>
            ) : (
              <Form {...signupForm}>
                <form onSubmit={signupForm.handleSubmit(handleSignup)} className="space-y-4">
                  <FormField control={signupForm.control} name="fullName" render={({ field }) => ( <FormItem><FormControl><div className="relative"><UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="Full Name" {...field} /></div></FormControl><FormMessage /></FormItem> )} />
                  <FormField control={signupForm.control} name="email" render={({ field }) => ( <FormItem><FormControl><div className="relative"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="Email" type="email" {...field} /></div></FormControl><FormMessage /></FormItem> )} />
                  <FormField control={signupForm.control} name="password" render={({ field }) => ( <FormItem><FormControl><div className="relative"><KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="Password" type="password" {...field} /></div></FormControl><FormMessage /></FormItem> )} />
                  <FormField control={signupForm.control} name="phone" render={({ field }) => ( <FormItem><FormControl><div className="relative"><Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="Phone Number" type="tel" {...field} /></div></FormControl><FormMessage /></FormItem> )} />
                   {error && <p className="text-sm font-medium text-destructive text-center">{error}</p>}
                  <Button type="submit" className="w-full font-semibold" variant="secondary" disabled={loading}>
                    {loading ? <Loader2 className="animate-spin" /> : "Sign Up"}
                  </Button>
                </form>
              </Form>
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
