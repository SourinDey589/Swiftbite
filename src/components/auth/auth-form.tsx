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
import { Loader2, Eye, EyeOff } from "lucide-react";
import { useState } from "react";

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
  const [showPassword, setShowPassword] = useState(false);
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
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-8">
        {mode === "signup" && (
          <>
            <FormField
              control={form.control}
              name="fullName"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder="Enter your full name" {...field} className="border-0 border-b rounded-none px-0 focus-visible:ring-0" suppressHydrationWarning />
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
                  <FormControl>
                       <Input placeholder="Enter your phone" {...field} type="tel" className="border-0 border-b rounded-none px-0 focus-visible:ring-0" suppressHydrationWarning />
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
              <FormControl>
                  <Input placeholder="Enter your email" {...field} type="email" className="border-0 border-b rounded-none px-0 focus-visible:ring-0" suppressHydrationWarning />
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
              <FormControl>
                <div className="relative">
                  <Input placeholder="Enter Password" {...field} type={showPassword ? "text" : "password"} className="border-0 border-b rounded-none px-0 focus-visible:ring-0" suppressHydrationWarning />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3">
                    {showPassword ? <EyeOff className="h-5 w-5 text-gray-400"/> : <Eye className="h-5 w-5 text-gray-400"/>}
                  </button>
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {error && <p className="text-sm font-medium text-destructive">{error}</p>}
        <Button type="submit" className="w-full transition-all duration-200 bg-gray-700 hover:bg-gray-800 text-white rounded-lg py-3" disabled={loading} suppressHydrationWarning>
          {loading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            mode === "login" ? "Login" : "SignUp"
          )}
        </Button>
      </form>
    </Form>
  );
}
