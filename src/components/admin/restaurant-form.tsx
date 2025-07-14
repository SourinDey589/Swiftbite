
"use client";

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
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Save } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { Restaurant, User, VerificationStatus } from "@/types";
import { verificationStatusList } from "@/types";

const restaurantFormSchema = z.object({
  name: z.string().min(2, "Restaurant name must be at least 2 characters.").max(100),
  cuisine: z.string().min(2, "Cuisine type must be at least 2 characters.").max(50),
  deliveryTime: z.string().regex(/^\d{1,2}-\d{1,2} min$/, "Invalid format (e.g., 25-35 min)."),
  address: z.string().min(10, "Full address is required.").max(200),
  
  contactPhone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format."),
  contactEmail: z.string().email("Invalid email address."),
  
  logoUrl: z.string().url({ message: "Please enter a valid URL." }).optional().or(z.literal("")),
  bannerUrl: z.string().url({ message: "Please enter a valid URL." }).optional().or(z.literal("")),
  'data-ai-hint': z.string().max(50, "AI hint is too long.").optional(),

  latitude: z.coerce.number().min(-90).max(90).optional().or(z.literal("")),
  longitude: z.coerce.number().min(-180).max(180).optional().or(z.literal("")),

  ownerId: z.string().min(1, "An owner must be assigned.").optional(),
  
  openingHours: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid time format (HH:MM)."),
  closingHours: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid time format (HH:MM)."),

  verificationStatus: z.enum(verificationStatusList as [VerificationStatus, ...VerificationStatus[]]).optional(),
  isActive: z.boolean(),
  
  supportManagerId: z.string().optional(),
  fssaiLicense: z.string().optional(),
  aiMenuPrompt: z.string().max(500, "AI Prompt is too long.").optional(),
});

export type RestaurantFormValues = z.infer<typeof restaurantFormSchema>;

interface RestaurantFormProps {
  onSubmit: (values: RestaurantFormValues) => Promise<void>;
  isSubmitting: boolean;
  defaultValues?: Partial<Restaurant>;
  owners: User[];
  supportManagers: User[];
  isApprovalFlow?: boolean;
  id?: string;
  hideSubmitButton?: boolean;
}

export function RestaurantForm({ 
  onSubmit, 
  isSubmitting, 
  defaultValues, 
  owners, 
  supportManagers, 
  isApprovalFlow = false,
  id,
  hideSubmitButton = false,
}: RestaurantFormProps) {

  const isOwnerView = owners.length === 0 && supportManagers.length === 0 && !isApprovalFlow;

  const form = useForm<RestaurantFormValues>({
    resolver: zodResolver(restaurantFormSchema),
    defaultValues: {
      name: defaultValues?.name || "",
      cuisine: defaultValues?.cuisine || "",
      deliveryTime: defaultValues?.deliveryTime || "",
      address: defaultValues?.address || "",
      contactPhone: defaultValues?.contactPhone || "",
      contactEmail: defaultValues?.contactEmail || "",
      logoUrl: defaultValues?.logoUrl || "",
      bannerUrl: defaultValues?.bannerUrl || "",
      'data-ai-hint': defaultValues?.['data-ai-hint'] || "",
      latitude: defaultValues?.latitude || '',
      longitude: defaultValues?.longitude || '',
      ownerId: defaultValues?.ownerId || "",
      openingHours: defaultValues?.openingHours || "09:00",
      closingHours: defaultValues?.closingHours || "22:00",
      verificationStatus: defaultValues?.verificationStatus || "pending",
      isActive: defaultValues?.isActive === undefined ? true : defaultValues.isActive,
      supportManagerId: defaultValues?.supportManagerId || "",
      fssaiLicense: defaultValues?.fssaiLicense || "",
      aiMenuPrompt: defaultValues?.aiMenuPrompt || "",
    },
  });

  const handleSubmit = (values: RestaurantFormValues) => {
    // In manual flow, ownerId is required. In approval flow, it's not present in the form.
    if (!isApprovalFlow && !isOwnerView && !values.ownerId) {
        form.setError("ownerId", { type: "manual", message: "An owner must be assigned for a manual entry." });
        return;
    }
    onSubmit(values);
  };

  return (
    <Form {...form}>
      <form id={id} onSubmit={form.handleSubmit(handleSubmit)} className="space-y-8">
        {/* Core Details */}
        <div className="p-4 border rounded-lg">
          <h3 className="text-lg font-medium mb-4">Core Details</h3>
          <div className="grid md:grid-cols-2 gap-6">
            <FormField control={form.control} name="name" render={({ field }) => ( <FormItem><FormLabel>Restaurant Name</FormLabel><FormControl><Input placeholder="Luigi's Pizzeria" {...field} /></FormControl><FormMessage /></FormItem> )}/>
            <FormField control={form.control} name="cuisine" render={({ field }) => ( <FormItem><FormLabel>Cuisine Type</FormLabel><FormControl><Input placeholder="Italian" {...field} /></FormControl><FormMessage /></FormItem> )}/>
            <FormField control={form.control} name="deliveryTime" render={({ field }) => ( <FormItem><FormLabel>Delivery Time</FormLabel><FormControl><Input placeholder="25-35 min" {...field} /></FormControl><FormMessage /></FormItem> )}/>
          </div>
        </div>
        
        {/* Contact & Address */}
        <div className="p-4 border rounded-lg">
          <h3 className="text-lg font-medium mb-4">Contact & Location</h3>
          <div className="grid md:grid-cols-2 gap-6">
            <FormField control={form.control} name="contactPhone" render={({ field }) => ( <FormItem><FormLabel>Contact Phone</FormLabel><FormControl><Input placeholder="+1234567890" {...field} disabled={isApprovalFlow} /></FormControl><FormMessage /></FormItem> )}/>
            <FormField control={form.control} name="contactEmail" render={({ field }) => ( <FormItem><FormLabel>Contact Email</FormLabel><FormControl><Input placeholder="contact@restaurant.com" {...field} disabled={isApprovalFlow} /></FormControl><FormMessage /></FormItem> )}/>
            <FormField control={form.control} name="address" render={({ field }) => ( <FormItem className="md:col-span-2"><FormLabel>Full Address</FormLabel><FormControl><Textarea placeholder="123 Pizza Lane, Flavor Town, 12345" {...field} /></FormControl><FormMessage /></FormItem> )}/>
            <FormField control={form.control} name="latitude" render={({ field }) => ( <FormItem><FormLabel>Latitude</FormLabel><FormControl><Input type="number" step="any" placeholder="40.7128" {...field} /></FormControl><FormMessage /></FormItem> )}/>
            <FormField control={form.control} name="longitude" render={({ field }) => ( <FormItem><FormLabel>Longitude</FormLabel><FormControl><Input type="number" step="any" placeholder="-74.0060" {...field} /></FormControl><FormMessage /></FormItem> )}/>
          </div>
        </div>

        {/* Branding & Media */}
        <div className="p-4 border rounded-lg">
          <h3 className="text-lg font-medium mb-4">Branding & Media</h3>
          <div className="grid md:grid-cols-2 gap-6">
            <FormField control={form.control} name="logoUrl" render={({ field }) => ( <FormItem><FormLabel>Logo URL</FormLabel><FormControl><Input placeholder="https://example.com/logo.png" {...field} /></FormControl><FormMessage /></FormItem> )}/>
            <FormField control={form.control} name="bannerUrl" render={({ field }) => ( <FormItem><FormLabel>Banner URL</FormLabel><FormControl><Input placeholder="https://example.com/banner.png" {...field} /></FormControl><FormMessage /></FormItem> )}/>
          </div>
        </div>
        
        {/* Operational Details */}
        <div className="p-4 border rounded-lg">
          <h3 className="text-lg font-medium mb-4">Operational Details</h3>
          <div className="grid md:grid-cols-2 gap-6">
            <FormField control={form.control} name="openingHours" render={({ field }) => ( <FormItem><FormLabel>Opening Hours</FormLabel><FormControl><Input type="time" {...field} /></FormControl><FormMessage /></FormItem> )}/>
            <FormField control={form.control} name="closingHours" render={({ field }) => ( <FormItem><FormLabel>Closing Hours</FormLabel><FormControl><Input type="time" {...field} /></FormControl><FormMessage /></FormItem> )}/>
            <FormField control={form.control} name="fssaiLicense" render={({ field }) => ( <FormItem className="md:col-span-2"><FormLabel>FSSAI License</FormLabel><FormControl><Input placeholder="12345678901234" {...field} /></FormControl><FormMessage /></FormItem> )}/>
          </div>
        </div>
        
        {/* Admin & Ownership */}
        {!isOwnerView && (
            <div className="p-4 border rounded-lg">
                <h3 className="text-lg font-medium mb-4">Ownership & Status</h3>
                <div className="grid md:grid-cols-2 gap-6">
                    {!isApprovalFlow && (
                        <FormField control={form.control} name="ownerId" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Restaurant Owner</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Select an owner..." /></SelectTrigger></FormControl>
                            <SelectContent>{owners.map(o => <SelectItem key={o.uid} value={o.uid}>{o.fullName || o.email} ({o.role})</SelectItem>)}</SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                        )}/>
                    )}
                    <FormField control={form.control} name="supportManagerId" render={({ field }) => (
                        <FormItem>
                        <FormLabel>Support Manager (Optional)</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Assign a manager" /></SelectTrigger></FormControl>
                            <SelectContent>{supportManagers.map(m => <SelectItem key={m.uid} value={m.uid}>{m.fullName}</SelectItem>)}</SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}/>
                    <FormField control={form.control} name="verificationStatus" render={({ field }) => (
                        <FormItem>
                        <FormLabel>Verification Status</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Set status" /></SelectTrigger></FormControl>
                            <SelectContent>{verificationStatusList.map(s => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}/>
                    <FormField control={form.control} name="isActive" render={({ field }) => (
                        <FormItem className="flex flex-col rounded-lg border p-3">
                        <FormLabel>Is Active?</FormLabel>
                        <div className="flex items-center gap-4">
                        <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                        <FormDescription>{field.value ? "Restaurant is visible to customers." : "Restaurant is hidden from customers."}</FormDescription>
                        </div>
                        <FormMessage />
                        </FormItem>
                    )}/>
                </div>
            </div>
        )}
        
        {isOwnerView && (
             <div className="p-4 border rounded-lg">
                <h3 className="text-lg font-medium mb-4">Restaurant Status</h3>
                <FormField control={form.control} name="isActive" render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                        <div className="space-y-0.5">
                            <FormLabel>Active for Orders</FormLabel>
                             <FormDescription>{field.value ? "Your restaurant is visible to customers." : "Your restaurant is hidden from customers."}</FormDescription>
                        </div>
                        <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </FormItem>
                )}/>
             </div>
        )}

        {/* AI Customization */}
        <div className="p-4 border rounded-lg">
            <h3 className="text-lg font-medium mb-4">AI Customization</h3>
            <FormField
                control={form.control}
                name="aiMenuPrompt"
                render={({ field }) => (
                <FormItem>
                    <FormLabel>AI Menu Generation Prompt</FormLabel>
                    <FormControl>
                    <Textarea
                        placeholder="e.g., 'A modern take on classic Indian street food. Focus on vegan options and shareable plates. Include one unique lassi drink.'"
                        {...field}
                    />
                    </FormControl>
                    <FormDescription>
                    Provide specific instructions for the AI to generate a more tailored menu. If left blank, the AI will use the cuisine type.
                    </FormDescription>
                    <FormMessage />
                </FormItem>
                )}
            />
        </div>

        {!hideSubmitButton && (
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            {defaultValues?.id ? "Save Changes" : "Create Restaurant"}
          </Button>
        )}
      </form>
    </Form>
  );
}
