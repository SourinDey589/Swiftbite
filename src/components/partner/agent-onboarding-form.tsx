
"use client";

import { useState } from "react";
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
import { useToast } from "@/hooks/use-toast";
import { createAgentApplication } from "@/data/db";
import { Loader2, Send, ArrowLeft, ArrowRight, User, Mail, Phone, MapPin, Bike, FileText, Banknote } from "lucide-react";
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
import { Textarea } from "../ui/textarea";

const vehicleTypes = ["Scooter", "Motorcycle", "Car", "Bicycle"];

const agentOnboardingSchema = z.object({
  fullName: z.string().min(2, "Your full name is required."),
  email: z.string().email("Please enter a valid email address."),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Please enter a valid phone number including country code."),
  address: z.string().min(10, "Your full address is required."),
  emergencyContact: z.string().min(10, "Emergency contact details are required."),
  
  vehicleType: z.string().min(1, "Please select your vehicle type."),
  vehicleRegistration: z.string().min(4, "Vehicle registration number is required."),
  drivingLicenseNumber: z.string().min(5, "Driving license number is required."),

  idProofUrl: z.string().url("Please provide a valid URL for your ID proof."),
  licenseProofUrl: z.string().url("Please provide a valid URL for your license proof."),
  insuranceProofUrl: z.string().url("Please provide a valid URL for your vehicle insurance."),
  
  bankAccountNumber: z.string().min(8, "Valid bank account number is required."),
  bankIfscCode: z.string().min(8, "Valid bank IFSC code is required."),
});

type AgentOnboardingFormValues = z.infer<typeof agentOnboardingSchema>;

const steps = [
  { id: 'Step 1', name: 'Personal Details', fields: ['fullName', 'email', 'phone', 'address', 'emergencyContact'], icon: User },
  { id: 'Step 2', name: 'Vehicle & License', fields: ['vehicleType', 'vehicleRegistration', 'drivingLicenseNumber'], icon: Bike },
  { id: 'Step 3', name: 'Documents & Bank', fields: ['idProofUrl', 'licenseProofUrl', 'insuranceProofUrl', 'bankAccountNumber', 'bankIfscCode'], icon: FileText },
];

export function AgentOnboardingForm() {
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const form = useForm<AgentOnboardingFormValues>({
    resolver: zodResolver(agentOnboardingSchema),
    defaultValues: {
      fullName: "", email: "", phone: "", address: "", emergencyContact: "",
      vehicleType: "", vehicleRegistration: "", drivingLicenseNumber: "",
      idProofUrl: "", licenseProofUrl: "", insuranceProofUrl: "",
      bankAccountNumber: "", bankIfscCode: "",
    },
  });

  const processForm = async (values: AgentOnboardingFormValues) => {
    setIsSubmitting(true);
    try {
      await createAgentApplication(values);
      setIsSuccess(true);
      form.reset();
      toast({
        title: "Application Submitted!",
        description: "Thank you for applying! Our team will review your details and get back to you shortly.",
        variant: "default",
      });
    } catch (error) {
      console.error("Failed to submit agent application:", error);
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
    const fields = steps[currentStep].fields as (keyof AgentOnboardingFormValues)[];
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
            <AlertTitle className="font-headline text-green-700">Application Received!</AlertTitle>
            <AlertDescription className="text-green-600">
            We've received your application to become a delivery partner. Our team will verify your documents and contact you within 48 hours.
            </AlertDescription>
            <Button onClick={() => setIsSuccess(false)} variant="link" className="text-green-700 px-0 h-auto mt-2">Submit another application</Button>
        </Alert>
    )
  }

  return (
    <Card className="shadow-2xl">
        <CardHeader>
            <CardTitle className="text-2xl font-headline">Apply to Deliver with SwiftBites</CardTitle>
            <CardDescription>Complete the steps below to start your journey.</CardDescription>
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
                                <FormField control={form.control} name="fullName" render={({ field }) => (<FormItem><FormLabel>Full Name</FormLabel><FormControl><div className="relative"><User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="email" render={({ field }) => (<FormItem><FormLabel>Email Address</FormLabel><FormControl><div className="relative"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" type="email" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="phone" render={({ field }) => (<FormItem><FormLabel>Phone Number</FormLabel><FormControl><div className="relative"><Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" type="tel" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="address" render={({ field }) => (<FormItem><FormLabel>Full Address</FormLabel><FormControl><Textarea className="pl-10" {...field} /></FormControl><MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="emergencyContact" render={({ field }) => (<FormItem><FormLabel>Emergency Contact (Name & Number)</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>)}/>
                            </div>
                        )}
                        {currentStep === 1 && (
                            <div className="space-y-6">
                                <FormField control={form.control} name="vehicleType" render={({ field }) => (<FormItem><FormLabel>Vehicle Type</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select your vehicle" /></SelectTrigger></FormControl><SelectContent>{vehicleTypes.map((type) => (<SelectItem key={type} value={type}>{type}</SelectItem>))}</SelectContent></Select><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="vehicleRegistration" render={({ field }) => (<FormItem><FormLabel>Vehicle Registration Number</FormLabel><FormControl><div className="relative"><Bike className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="drivingLicenseNumber" render={({ field }) => (<FormItem><FormLabel>Driving License Number</FormLabel><FormControl><div className="relative"><FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                            </div>
                        )}
                         {currentStep === 2 && (
                            <div className="space-y-6">
                                <FormField control={form.control} name="idProofUrl" render={({ field }) => (<FormItem><FormLabel>Government ID Proof (URL)</FormLabel><FormControl><Input placeholder="https://link-to-your-id-image.com" {...field} /></FormControl><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="licenseProofUrl" render={({ field }) => (<FormItem><FormLabel>Driving License Proof (URL)</FormLabel><FormControl><Input placeholder="https://link-to-your-license-image.com" {...field} /></FormControl><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="insuranceProofUrl" render={({ field }) => (<FormItem><FormLabel>Vehicle Insurance Proof (URL)</FormLabel><FormControl><Input placeholder="https://link-to-your-insurance-image.com" {...field} /></FormControl><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="bankAccountNumber" render={({ field }) => (<FormItem><FormLabel>Bank Account Number</FormLabel><FormControl><div className="relative"><Banknote className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
                                <FormField control={form.control} name="bankIfscCode" render={({ field }) => (<FormItem><FormLabel>Bank IFSC Code</FormLabel><FormControl><div className="relative"><Banknote className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" {...field} /></div></FormControl><FormMessage /></FormItem>)}/>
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
                            Submit Application
                        </Button>
                    )}
                </div>
            </form>
            </Form>
        </CardContent>
    </Card>
  );
}
