
"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { createRestaurantApplication } from "@/data/db";
import { Loader2, Send } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";


const onboardingSchema = z.object({
  ownerName: z.string().min(2, "Owner name is required."),
  restaurantName: z.string().min(2, "Restaurant name is required."),
  email: z.string().email("Please enter a valid email address."),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Please enter a valid phone number."),
  city: z.string().min(2, "City is required."),
  cuisineType: z.string().min(3, "Cuisine type is required."),
  hasFssai: z.boolean().default(false).refine(val => val === true, {
    message: "You must have an FSSAI license to register."
  }),
});

type OnboardingFormValues = z.infer<typeof onboardingSchema>;

export function OnboardingForm() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const form = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      ownerName: "",
      restaurantName: "",
      email: "",
      phone: "",
      city: "",
      cuisineType: "",
      hasFssai: false,
    },
  });

  const onSubmit = async (values: OnboardingFormValues) => {
    setIsSubmitting(true);
    try {
      await createRestaurantApplication(values);
      setIsSuccess(true);
      form.reset();
      toast({
        title: "Application Submitted!",
        description: "Thank you! Our team will review your application and contact you soon.",
        variant: "default",
      });
    } catch (error) {
      console.error("Failed to submit application:", error);
      toast({
        title: "Submission Failed",
        description: "There was an error submitting your application. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <Alert variant="default" className="bg-green-500/10 border-green-500/30">
        <Send className="h-5 w-5 text-green-600" />
        <AlertTitle className="font-headline text-green-700">Thank You!</AlertTitle>
        <AlertDescription className="text-green-600">
          Your partnership application has been received. Our team will get back to you within 24 hours.
        </AlertDescription>
         <Button onClick={() => setIsSuccess(false)} variant="link" className="text-green-700 px-0 h-auto mt-2">Submit another application</Button>
      </Alert>
    )
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid md:grid-cols-2 gap-4">
            <FormField control={form.control} name="ownerName" render={({ field }) => (<FormItem><FormLabel>Owner's Full Name</FormLabel><FormControl><Input placeholder="John Doe" {...field} /></FormControl><FormMessage /></FormItem>)}/>
            <FormField control={form.control} name="restaurantName" render={({ field }) => (<FormItem><FormLabel>Restaurant Name</FormLabel><FormControl><Input placeholder="The Golden Spoon" {...field} /></FormControl><FormMessage /></FormItem>)}/>
        </div>
        <FormField control={form.control} name="email" render={({ field }) => (<FormItem><FormLabel>Contact Email</FormLabel><FormControl><Input type="email" placeholder="contact@goldenspoon.com" {...field} /></FormControl><FormMessage /></FormItem>)}/>
        <FormField control={form.control} name="phone" render={({ field }) => (<FormItem><FormLabel>Contact Phone</FormLabel><FormControl><Input type="tel" placeholder="+1234567890" {...field} /></FormControl><FormMessage /></FormItem>)}/>
        <div className="grid md:grid-cols-2 gap-4">
             <FormField control={form.control} name="city" render={({ field }) => (<FormItem><FormLabel>City</FormLabel><FormControl><Input placeholder="New York" {...field} /></FormControl><FormMessage /></FormItem>)}/>
             <FormField control={form.control} name="cuisineType" render={({ field }) => (<FormItem><FormLabel>Primary Cuisine</FormLabel><FormControl><Input placeholder="Italian, Mexican" {...field} /></FormControl><FormMessage /></FormItem>)}/>
        </div>
        <FormField
          control={form.control}
          name="hasFssai"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>
                  I confirm that my restaurant has a valid FSSAI license.
                </FormLabel>
                <FormDescription>
                  This is required for partnership verification.
                </FormDescription>
                 <FormMessage />
              </div>
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? (<Loader2 className="mr-2 h-4 w-4 animate-spin" />) : (<Send className="mr-2 h-4 w-4" />)}
          Submit Application
        </Button>
      </form>
    </Form>
  );
}

    