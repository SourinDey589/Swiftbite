
"use client";

import { useState, useRef, useEffect } from "react";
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
import { Loader2, Send, ArrowLeft, ArrowRight, User, Mail, Phone, Store, Utensils, MapPin, Palette, FileText, Fingerprint, LocateFixed, Hash } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { Progress } from "../ui/progress";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { AnimatePresence, motion } from "framer-motion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Country, State, City, ICountry, IState, ICity } from 'country-state-city';


const onboardingSchema = z.object({
  ownerName: z.string().min(2, "Owner name is required."),
  email: z.string().email("Please enter a valid email address."),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Please enter a valid phone number including country code (e.g., +911234567890)."),
  restaurantName: z.string().min(2, "Restaurant name is required."),
  address: z.string().min(5, "Please enter a valid street address."),
  country: z.string().min(1, "Please select a country."),
  state: z.string().min(1, "Please select a state."),
  city: z.string().min(1, "Please select a city."),
  pincode: z.string().min(3, "Please enter a valid pincode/zipcode."),
  latitude: z.coerce.number().min(-90).max(90).optional().or(z.literal("")),
  longitude: z.coerce.number().min(-180).max(180).optional().or(z.literal("")),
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
  { id: 'Step 2', name: 'Restaurant Details', fields: ['restaurantName', 'country', 'state', 'city', 'address', 'pincode', 'cuisineType', 'latitude', 'longitude'], icon: Store },
  { id: 'Step 3', name: 'Documents & Branding', fields: ['logoUrl', 'bannerUrl', 'fssaiLicenseNumber', 'gstin', 'pan'], icon: FileText },
];

export function OnboardingForm() {
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const [countries, setCountries] = useState<ICountry[]>([]);
  const [states, setStates] = useState<IState[]>([]);
  const [cities, setCities] = useState<ICity[]>([]);
  
  const [selectedCountry, setSelectedCountry] = useState<string>('');
  const [selectedState, setSelectedState] = useState<string>('');

  const form = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      ownerName: "",
      restaurantName: "",
      email: "",
      phone: "",
      address: "",
      country: "",
      state: "",
      city: "",
      pincode: "",
      latitude: "",
      longitude: "",
      cuisineType: "",
      logoUrl: "",
      bannerUrl: "",
      fssaiLicenseNumber: "",
      gstin: "",
      pan: "",
    },
  });

  useEffect(() => {
    setCountries(Country.getAllCountries());
  }, []);

  useEffect(() => {
    if (selectedCountry) {
      setStates(State.getStatesOfCountry(selectedCountry));
      setCities([]);
      form.setValue('state', '');
      form.setValue('city', '');
    }
  }, [selectedCountry, form]);

  useEffect(() => {
    if (selectedCountry && selectedState) {
      setCities(City.getCitiesOfState(selectedCountry, selectedState));
      form.setValue('city', '');
    }
  }, [selectedCountry, selectedState, form]);

  const processForm = async (values: OnboardingFormValues) => {
    setIsSubmitting(true);
    try {
      const fullAddress = `${values.address}, ${values.city}, ${values.pincode}, ${values.state}, ${Country.getCountryByCode(values.country)?.name}`;
      
      const applicationData = {
          ...values,
          latitude: values.latitude ? Number(values.latitude) : undefined,
          longitude: values.longitude ? Number(values.longitude) : undefined,
          address: fullAddress, // The full concatenated address for storage
      };

      await createRestaurantApplication(applicationData);
      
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
                                <FormField control={form.control} name="phone" render={({ field }) => (<FormItem><FormLabel>Contact Phone</FormLabel><FormControl><div className="relative"><Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" type="tel" placeholder="+911234567890" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                            </div>
                        )}
                        {currentStep === 1 && (
                            <div className="space-y-6">
                                <FormField control={form.control} name="restaurantName" render={({ field }) => (<FormItem><FormLabel>Restaurant Name</FormLabel><FormControl><div className="relative"><Store className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="The Golden Spoon" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <FormField control={form.control} name="country" render={({ field }) => (<FormItem><FormLabel>Country</FormLabel><Select onValueChange={(value) => { field.onChange(value); setSelectedCountry(value); }} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select a country" /></SelectTrigger></FormControl><SelectContent>{countries.map((country) => (<SelectItem key={country.isoCode} value={country.isoCode}>{country.name}</SelectItem>))}</SelectContent></Select><FormMessage /></FormItem>)}/>
                                  <FormField control={form.control} name="state" render={({ field }) => (<FormItem><FormLabel>State</FormLabel><Select onValueChange={(value) => { field.onChange(value); setSelectedState(value); }} value={field.value} disabled={!selectedCountry}><FormControl><SelectTrigger><SelectValue placeholder="Select a state" /></SelectTrigger></FormControl><SelectContent>{states.map((state) => (<SelectItem key={state.isoCode} value={state.isoCode}>{state.name}</SelectItem>))}</SelectContent></Select><FormMessage /></FormItem>)}/>
                                  <FormField control={form.control} name="city" render={({ field }) => (<FormItem><FormLabel>City</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={!selectedState}><FormControl><SelectTrigger><SelectValue placeholder="Select a city" /></SelectTrigger></FormControl><SelectContent>{cities.map((city) => (<SelectItem key={city.name} value={city.name}>{city.name}</SelectItem>))}</SelectContent></Select><FormMessage /></FormItem>)}/>
                                  <FormField control={form.control} name="pincode" render={({ field }) => (<FormItem><FormLabel>Pincode / Zip Code</FormLabel><FormControl><div className="relative"><Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="400050" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                                </div>

                                <FormField control={form.control} name="address" render={({ field }) => (<FormItem><FormLabel>Street Address</FormLabel><FormControl><div className="relative"><MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="e.g., 123 Foodie Lane" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="cuisineType" render={({ field }) => (<FormItem><FormLabel>Primary Cuisine</FormLabel><FormControl><div className="relative"><Utensils className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="Italian, Mexican" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <FormField control={form.control} name="latitude" render={({ field }) => (<FormItem><FormLabel>Latitude (Optional)</FormLabel><FormControl><div className="relative"><LocateFixed className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input type="number" className="pl-10" placeholder="19.0760" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                                  <FormField control={form.control} name="longitude" render={({ field }) => (<FormItem><FormLabel>Longitude (Optional)</FormLabel><FormControl><div className="relative"><LocateFixed className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input type="number" className="pl-10" placeholder="72.8777" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                                </div>
                            </div>
                        )}
                         {currentStep === 2 && (
                            <div className="space-y-6">
                                <FormField control={form.control} name="logoUrl" render={({ field }) => (<FormItem><FormLabel>Logo URL (Optional)</FormLabel><FormControl><Input placeholder="https://example.com/logo.png" {...field} /></FormControl><FormDescription>A direct link to your restaurant's logo image.</FormDescription><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="bannerUrl" render={({ field }) => (<FormItem><FormLabel>Banner URL (Optional)</FormLabel><FormControl><Input placeholder="https://example.com/banner.jpg" {...field} /></FormControl><FormDescription>A link to a wide image for your restaurant page.</FormDescription><FormMessage /></FormItem>)}/>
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
