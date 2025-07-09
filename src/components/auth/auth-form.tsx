
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Loader2, ChefHat, Mail, KeyRound, Phone } from "lucide-react";

// Base schema for login
const baseSchema = z.object({
  email: z.string().email({ message: "Invalid email address." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
});

// Schema for signup, extending base with fullName and phone
const signupSchema = baseSchema.extend({
  fullName: z.string().min(2, { message: "Full name must be at least 2 characters." }),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, { message: "Invalid phone number format (e.g., +1234567890)." }),
});

// Determine which schema to use based on mode
const getFormSchema = (mode: "login" | "signup") => {
  return mode === "signup" ? signupSchema : baseSchema;
};

// TypeScript type for form values, ensuring it covers both schemas
export type AuthFormValues = z.infer<typeof baseSchema> & Partial<z.infer<typeof signupSchema>>;


interface AuthFormProps {
  mode: "login" | "signup";
  onSubmit: (values: AuthFormValues) => Promise<void>;
  loading: boolean;
  error: string | null;
}

export function AuthForm({ mode, onSubmit, loading, error }: AuthFormProps) {
  const formSchemaToUse = getFormSchema(mode);
  const form = useForm<AuthFormValues>({
    resolver: zodResolver(formSchemaToUse),
    defaultValues: {
      email: "",
      password: "",
      fullName: "", // Initialize, will only be validated in signup mode
      phone: "",    // Initialize, will only be validated in signup mode
    },
  });

  const handleSubmit = async (values: AuthFormValues) => {
    await onSubmit(values);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
        {mode === "signup" && (
          <>
            <FormField
              control={form.control}
              name="fullName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <ChefHat className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input placeholder="Chef John Doe" {...field} className="pl-10" suppressHydrationWarning />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone Number</FormLabel>
                  <FormControl>
                    <div className="relative">
                       <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                       <Input placeholder="+1234567890" {...field} type="tel" className="pl-10" suppressHydrationWarning />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        )}
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="you@example.com" {...field} type="email" className="pl-10" suppressHydrationWarning />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Your Secret Ingredient" {...field} type="password" className="pl-10" suppressHydrationWarning />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {error && <p className="text-sm font-medium text-destructive">{error}</p>}
        <Button type="submit" className="w-full transition-all duration-200 hover:scale-105 hover:shadow-lg hover:shadow-primary/30" disabled={loading} suppressHydrationWarning>
          {loading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            mode === "login" ? "Log In" : "Sign Up"
          )}
        </Button>
      </form>
    </Form>
  );
}
