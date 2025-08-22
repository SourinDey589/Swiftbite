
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
import { useEffect } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { tableShapes } from "@/types";

export const tableFormSchema = z.object({
  name: z.string().min(1, "Table name or number is required.").max(50),
  capacity: z.coerce.number().min(1, "Capacity must be at least 1.").max(20, "Capacity seems too high."),
  shape: z.enum(tableShapes),
});

export type TableFormValues = z.infer<typeof tableFormSchema>;

interface TableFormProps {
  onSubmit: (values: TableFormValues) => Promise<void>;
  isSubmitting: boolean;
  defaultValues?: Partial<TableFormValues>;
  onClose: () => void;
  mode?: "add" | "edit";
}

export function TableForm({ onSubmit, isSubmitting, defaultValues, onClose, mode = "add" }: TableFormProps) {
  const form = useForm<TableFormValues>({
    resolver: zodResolver(tableFormSchema),
    defaultValues: {
      name: "",
      capacity: 2,
      shape: 'rectangle',
      ...defaultValues
    },
  });

  useEffect(() => {
    if (defaultValues) {
      form.reset(defaultValues);
    }
  }, [defaultValues, form]);

  const handleSubmit = async (values: TableFormValues) => {
    await onSubmit(values);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <FormField control={form.control} name="name" render={({ field }) => ( <FormItem><FormLabel>Table Name / Number</FormLabel><FormControl><Input placeholder="Table 5" {...field} /></FormControl><FormMessage /></FormItem> )}/>
        <div className="grid grid-cols-2 gap-4">
            <FormField control={form.control} name="capacity" render={({ field }) => ( <FormItem><FormLabel>Capacity (Seats)</FormLabel><FormControl><Input type="number" placeholder="4" {...field} /></FormControl><FormMessage /></FormItem> )}/>
            <FormField control={form.control} name="shape" render={({ field }) => ( <FormItem><FormLabel>Shape</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select shape" /></SelectTrigger></FormControl><SelectContent>{tableShapes.map(shape => <SelectItem key={shape} value={shape} className="capitalize">{shape}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )}/>
        </div>
        
        <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              {mode === "edit" ? "Save Changes" : "Add Table"}
            </Button>
        </div>
      </form>
    </Form>
  );
}
