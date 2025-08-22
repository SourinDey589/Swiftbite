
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
import { Loader2, Save } from "lucide-react";
import { tableShapes, TableShape } from "@/types";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";

export const bulkTableFormSchema = z.object({
  namePrefix: z.string().min(1, "Prefix is required.").max(20, "Prefix is too long."),
  startNumber: z.coerce.number().min(1, "Start number must be at least 1."),
  endNumber: z.coerce.number().min(1, "End number must be at least 1."),
  capacity: z.coerce.number().min(1, "Capacity must be at least 1.").max(20, "Capacity seems too high."),
  shape: z.enum(tableShapes),
}).refine(data => data.endNumber >= data.startNumber, {
  message: "End number must be greater than or equal to start number.",
  path: ["endNumber"], // path of error
});

export type BulkTableFormValues = z.infer<typeof bulkTableFormSchema>;

interface BulkTableFormProps {
  onSubmit: (values: BulkTableFormValues) => Promise<void>;
  isSubmitting: boolean;
  onClose: () => void;
}

export function BulkTableForm({ onSubmit, isSubmitting, onClose }: BulkTableFormProps) {
  const form = useForm<BulkTableFormValues>({
    resolver: zodResolver(bulkTableFormSchema),
    defaultValues: {
      namePrefix: "Table",
      startNumber: 1,
      endNumber: 10,
      capacity: 4,
      shape: 'rectangle',
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="namePrefix" render={({ field }) => ( <FormItem><FormLabel>Table Name Prefix</FormLabel><FormControl><Input placeholder="Table" {...field} /></FormControl><FormMessage /></FormItem> )}/>
        
        <div className="grid grid-cols-2 gap-4">
            <FormField control={form.control} name="startNumber" render={({ field }) => ( <FormItem><FormLabel>Start Number</FormLabel><FormControl><Input type="number" placeholder="1" {...field} /></FormControl><FormMessage /></FormItem> )}/>
            <FormField control={form.control} name="endNumber" render={({ field }) => ( <FormItem><FormLabel>End Number</FormLabel><FormControl><Input type="number" placeholder="10" {...field} /></FormControl><FormMessage /></FormItem> )}/>
        </div>
        
         <div className="grid grid-cols-2 gap-4">
            <FormField control={form.control} name="capacity" render={({ field }) => ( <FormItem><FormLabel>Capacity (Seats)</FormLabel><FormControl><Input type="number" placeholder="4" {...field} /></FormControl><FormMessage /></FormItem> )}/>
            <FormField control={form.control} name="shape" render={({ field }) => ( <FormItem><FormLabel>Shape</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select shape" /></SelectTrigger></FormControl><SelectContent>{tableShapes.map(shape => <SelectItem key={shape} value={shape} className="capitalize">{shape}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )}/>
        </div>
        
        <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Add Tables
            </Button>
        </div>
      </form>
    </Form>
  );
}
