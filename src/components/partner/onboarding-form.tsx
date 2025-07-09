
"use client";

import { useState, useRef } from "react";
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
import { useToast } from "@/hooks/use-toast";
import { createRestaurantApplication } from "@/data/db";
import { Loader2, Send, ArrowLeft, ArrowRight, User, Mail, Phone, Store, Utensils, MapPin, Palette, FileText, Fingerprint } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { Progress } from "../ui/progress";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { AnimatePresence, motion } from "framer-motion";
import { useLoadScript, Autocomplete } from "@react-google-maps/api";
import { AlertTriangle } from "lucide-react";


const libraries: "places"[] = ["places"];

const onboardingSchema = z.object({
  ownerName: z.string().min(2, "Owner name is required."),
  email: z.string().email("Please enter a valid email address."),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Please enter a valid phone number."),
  restaurantName: z.string().min(2, "Restaurant name is required."),
  address: z.string().min(10, "Please select a valid, full address.").describe("Autocompleted address"),
  city: z.string().min(2, "City is required."),
  cuisineType: z.string().min(3, "Cuisine type is required."),
  logoUrl: z.string().url({ message: "Please enter a valid URL." }).optional().or(z.literal('')),
  bannerUrl: z.string().url({ message: "Please enter a valid URL." }).optional().or(z.literal('')),
  fssaiLicenseNumber: z.string().min(14, "A valid 14-digit FSSAI license number is required.").max(14, "FSSAI license must be 14 digits."),
  gstin: z.string().min(15, "GSTIN must be 15 characters.").max(15, "GSTIN must be 15 characters.").optional().or(z.literal('')),
  pan: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Please enter a valid 10-character PAN.").optional().or(z.literal('')),
});

type OnboardingFormValues = z.infer<typeof onboardingSchema>;

const steps = [
  { id: 'Step 1', name: 'Contact Information', fields: ['ownerName', 'email', 'phone'], icon: User },
  { id: 'Step 2', name: 'Restaurant Details', fields: ['restaurantName', 'address', 'city', 'cuisineType'], icon: Store },
  { id: 'Step 3', name: 'Documents & Branding', fields: ['logoUrl', 'bannerUrl', 'fssaiLicenseNumber', 'gstin', 'pan'], icon: FileText },
];

export function OnboardingForm() {
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const isApiKeyValid = !!(apiKey && !apiKey.includes("YOUR_KEY_HERE") && apiKey !== "GOOGLE_API_KEY");

  const { isLoaded, loadError } = useLoadScript({
      googleMapsApiKey: isApiKeyValid ? apiKey : "",
      libraries,
  });
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);

  const form = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      ownerName: "",
      restaurantName: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      cuisineType: "",
      logoUrl: "",
      bannerUrl: "",
      fssaiLicenseNumber: "",
      gstin: "",
      pan: "",
    },
  });

  const onAutocompleteLoad = (autocomplete: google.maps.places.Autocomplete) => {
    autocompleteRef.current = autocomplete;
  };

  const onPlaceChanged = () => {
    if (autocompleteRef.current) {
        const place = autocompleteRef.current.getPlace();
        if (place && place.formatted_address && place.address_components) {
            form.setValue("address", place.formatted_address);

            const cityComponent = place.address_components.find(c => 
                c.types.includes("locality") || c.types.includes("administrative_area_level_2")
            );
            if (cityComponent) {
                form.setValue("city", cityComponent.long_name);
            }
            form.trigger(["address", "city"]);
        }
    }
  };

  const processForm = async (values: OnboardingFormValues) => {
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

  const next = async () => {
    const fields = steps[currentStep].fields as (keyof OnboardingFormValues)[];
    const output = await form.trigger(fields, { shouldFocus: true });
    if (!output) return;

    if (currentStep < steps.length - 1) {
      setCurrentStep(step => step + 1);
    }
  };

  const prev = () => {
    if (currentStep > 0) {
      setCurrentStep(step => step - 1);
    }
  };

  const progressValue = ((currentStep + 1) / (steps.length + 1)) * 100;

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
    <Card className="shadow-2xl">
        <CardHeader>
            <CardTitle className="text-2xl font-headline">Become a SwiftBites Partner</CardTitle>
            <CardDescription>Follow the steps to get your restaurant online.</CardDescription>
        </CardHeader>
        <CardContent>
            <div className="mb-6">
                <Progress value={progressValue} className="h-2" />
                <p className="text-sm text-muted-foreground mt-2 text-center">{steps[currentStep].id}: {steps[currentStep].name}</p>
            </div>
            
            <Form {...form}>
            <form onSubmit={form.handleSubmit(processForm)} className="space-y-6">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={currentStep}
                        initial={{ x: 30, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: -30, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                    >
                        {currentStep === 0 && (
                            <div className="space-y-6">
                                <FormField control={form.control} name="ownerName" render={({ field }) => (<FormItem><FormLabel>Owner's Full Name</FormLabel><FormControl><div className="relative"><User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="John Doe" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="email" render={({ field }) => (<FormItem><FormLabel>Contact Email</FormLabel><FormControl><div className="relative"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" type="email" placeholder="contact@goldenspoon.com" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="phone" render={({ field }) => (<FormItem><FormLabel>Contact Phone</FormLabel><FormControl><div className="relative"><Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" type="tel" placeholder="+1234567890" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                            </div>
                        )}
                        {currentStep === 1 && (
                            <div className="space-y-6">
                                <FormField control={form.control} name="restaurantName" render={({ field }) => (<FormItem><FormLabel>Restaurant Name</FormLabel><FormControl><div className="relative"><Store className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="The Golden Spoon" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                                
                                <FormField
                                    control={form.control}
                                    name="address"
                                    render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Restaurant Address</FormLabel>
                                        <FormControl>
                                            {isApiKeyValid && isLoaded ? (
                                                <Autocomplete
                                                onLoad={onAutocompleteLoad}
                                                onPlaceChanged={onPlaceChanged}
                                                fields={["address_components", "formatted_address", "geometry"]}
                                                >
                                                <div className="relative">
                                                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                                    <Input
                                                        className="pl-10"
                                                        placeholder="Start typing your restaurant's address..."
                                                        {...field}
                                                    />
                                                </div>
                                                </Autocomplete>
                                            ) : (
                                                 <div className="relative">
                                                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                                    <Input
                                                        className="pl-10"
                                                        placeholder="Enter address manually"
                                                        {...field}
                                                    />
                                                </div>
                                            )}
                                        </FormControl>
                                        {!isApiKeyValid ? (
                                            <Alert variant="destructive" className="mt-2 text-xs">
                                                <AlertTriangle className="h-4 w-4" />
                                                <AlertTitle>Autocomplete Disabled</AlertTitle>
                                                <AlertDescription>
                                                   Please add a valid `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` to your .env file to enable address suggestions.
                                                </AlertDescription>
                                            </Alert>
                                        ) : loadError ? (
                                            <FormDescription className="text-destructive">
                                                Could not load Google Maps. Please check your connection and API key settings.
                                            </FormDescription>
                                        ) : (
                                            <FormDescription>Select your address from the list for accuracy.</FormDescription>
                                        )}
                                        <FormMessage />
                                    </FormItem>
                                    )}
                                />

                                <FormField control={form.control} name="city" render={({ field }) => (<FormItem><FormLabel>City</FormLabel><FormControl><Input placeholder="City will be auto-filled" {...field} /></FormControl><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="cuisineType" render={({ field }) => (<FormItem><FormLabel>Primary Cuisine</FormLabel><FormControl><div className="relative"><Utensils className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="Italian, Mexican" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                            </div>
                        )}
                         {currentStep === 2 && (
                            <div className="space-y-6">
                                <FormField control={form.control} name="logoUrl" render={({ field }) => (<FormItem><FormLabel>Logo URL</FormLabel><FormControl><Input placeholder="https://example.com/logo.png" {...field} /></FormControl><FormDescription>A direct link to your restaurant's logo image.</FormDescription><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="bannerUrl" render={({ field }) => (<FormItem><FormLabel>Banner URL</FormLabel><FormControl><Input placeholder="https://example.com/banner.jpg" {...field} /></FormControl><FormDescription>A link to a wide image for your restaurant page.</FormDescription><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="fssaiLicenseNumber" render={({ field }) => (<FormItem><FormLabel>FSSAI License Number</FormLabel><FormControl><div className="relative"><FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="14-digit number" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="gstin" render={({ field }) => (<FormItem><FormLabel>GSTIN (Optional)</FormLabel><FormControl><div className="relative"><FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="15-character number" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="pan" render={({ field }) => (<FormItem><FormLabel>PAN (Optional)</FormLabel><FormControl><div className="relative"><Fingerprint className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="10-character number" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                            </div>
                        )}
                    </motion.div>
                </AnimatePresence>
                
                <div className="flex justify-between pt-4">
                    <Button type="button" onClick={prev} disabled={currentStep === 0 || isSubmitting} variant="outline">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back
                    </Button>
                    {currentStep < steps.length - 1 ? (
                        <Button type="button" onClick={next} disabled={isSubmitting}>
                            Next <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                    ) : (
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                            Submit for Approval
                        </Button>
                    )}
                </div>
            </form>
            </Form>
        </CardContent>
    </Card>
  );
}
