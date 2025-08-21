
"use client";

import { useState, useEffect, useMemo } from "react";
import type { Restaurant, Table, TableBooking } from "@/types";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CalendarIcon, Users, Clock, Loader2, PartyPopper } from "lucide-react";
import { format, add, startOfDay } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { getBookingsForRestaurantByDate } from "@/data/db";
import { createBookingFlow } from "@/ai/flows/create-booking-flow";

interface TableBookingClientProps {
  restaurant: Restaurant;
  initialBookings: TableBooking[];
}

export function TableBookingClient({ restaurant, initialBookings }: TableBookingClientProps) {
  const { user, isLoggedIn } = useAuth();
  const { toast } = useToast();
  
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(startOfDay(new Date()));
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [numberOfGuests, setNumberOfGuests] = useState<number>(2);
  const [bookingsForDate, setBookingsForDate] = useState<TableBooking[]>(initialBookings);
  
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState<any | null>(null);

  // Regenerate time slots based on restaurant hours
  const timeSlots = useMemo(() => {
    const slots = [];
    if (!restaurant.openingHours || !restaurant.closingHours) return [];

    const [openHour, openMinute] = restaurant.openingHours.split(':').map(Number);
    const [closeHour, closeMinute] = restaurant.closingHours.split(':').map(Number);

    let currentTime = new Date();
    currentTime.setHours(openHour, openMinute, 0, 0);

    const closingTime = new Date();
    closingTime.setHours(closeHour, closeMinute, 0, 0);

    while (currentTime < closingTime) {
      slots.push(format(currentTime, "HH:mm"));
      currentTime = add(currentTime, { minutes: 30 });
    }
    return slots;
  }, [restaurant.openingHours, restaurant.closingHours]);

  // Fetch bookings when the date changes (for admin/owner view)
  useEffect(() => {
    if (!selectedDate) return;
    const fetchBookings = async () => {
      setLoadingBookings(true);
      try {
        const bookings = await getBookingsForRestaurantByDate(restaurant.id, selectedDate);
        setBookingsForDate(bookings);
      } catch (error) {
        toast({ title: "Failed to fetch bookings", variant: "destructive" });
      } finally {
        setLoadingBookings(false);
      }
    };
    fetchBookings();
  }, [selectedDate, restaurant.id, toast]);
  
  // This logic now only affects the UI for admins/owners who can see all bookings.
  const availableTables = useMemo(() => {
    // For regular users or if no time is selected, show all tables that meet capacity.
    // The server will handle conflict checks.
    if (!selectedTime || !user || (user.role !== 'admin' && user.role !== 'restaurant')) {
      return (restaurant.tables || []).filter(t => t.capacity >= numberOfGuests);
    }
    
    // For admins/owners, show a preview of availability.
    const bookedTableIds = bookingsForDate
      .filter(b => b.bookingDate && format(new Date(b.bookingDate), 'HH:mm') === selectedTime)
      .map(b => b.tableId);
        
    return (restaurant.tables || []).filter(
      table => !bookedTableIds.includes(table.id) && table.capacity >= numberOfGuests
    );
  }, [selectedTime, numberOfGuests, bookingsForDate, restaurant.tables, user]);

  const handleBooking = async (table: Table) => {
    if (!isLoggedIn || !user) {
        toast({ title: "Please log in", description: "You must be logged in to book a table.", variant: "destructive" });
        return;
    }
    if (!selectedDate || !selectedTime) {
        toast({ title: "Please select a date and time.", variant: "destructive" });
        return;
    }

    setIsSubmitting(true);
    try {
        const [hour, minute] = selectedTime.split(':').map(Number);
        const bookingDate = new Date(selectedDate);
        bookingDate.setHours(hour, minute);

        // Call the secure Genkit flow instead of the direct DB function
        const newBooking = await createBookingFlow({
            restaurantId: restaurant.id,
            userId: user.uid,
            tableId: table.id,
            tableName: table.name,
            bookingDate: bookingDate.toISOString(), // Convert to string before sending
            numberOfGuests: numberOfGuests,
        });
        
        setBookingSuccess(newBooking);
        toast({ title: "Booking Confirmed!", description: `Your table for ${numberOfGuests} at ${restaurant.name} is booked.` });
        
        // Admins/owners can see the updated booking list immediately
        if (user.role === 'admin' || user.role === 'restaurant') {
            // Manually add the new booking to the local state to update the UI
            setBookingsForDate(prev => [...prev, { ...newBooking, bookingDate: new Date(newBooking.bookingDate), createdAt: new Date(newBooking.createdAt) }]);
        }

    } catch (error: any) {
        // This safer catch block prevents crashes.
        const errorMessage = error?.message || "An unknown error occurred.";
        toast({ title: "Booking Failed", description: errorMessage, variant: "destructive" });
    } finally {
        setIsSubmitting(false);
    }
  };
  
  if (bookingSuccess) {
    return (
        <Card className="sticky top-24 shadow-lg bg-green-500/10 border-green-500/30">
            <CardHeader>
                <CardTitle className="text-xl font-headline flex items-center gap-2 text-green-700">
                    <PartyPopper /> Booking Confirmed!
                </CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-2 text-green-800">
                <p><strong>Restaurant:</strong> {restaurant.name}</p>
                <p><strong>Date:</strong> {format(new Date(bookingSuccess.bookingDate), "PPP")}</p>
                <p><strong>Time:</strong> {format(new Date(bookingSuccess.bookingDate), "p")}</p>
                <p><strong>Guests:</strong> {bookingSuccess.numberOfGuests}</p>
                <p><strong>Table:</strong> {bookingSuccess.tableName}</p>
                <p className="pt-2 text-xs">A confirmation has been sent to your email.</p>
                <Button variant="link" onClick={() => setBookingSuccess(null)} className="p-0 h-auto text-green-700">
                  Book another table
                </Button>
            </CardContent>
        </Card>
    );
  }

  // Use the memoized availableTables for display
  const tablesToShow = availableTables;

  return (
    <Card className="sticky top-24 shadow-lg">
      <CardHeader>
        <CardTitle className="text-xl font-headline">Book a Table</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="text-sm font-medium">Guests</label>
              <Select value={String(numberOfGuests)} onValueChange={(val) => setNumberOfGuests(Number(val))}>
                <SelectTrigger><SelectValue placeholder="Select guests" /></SelectTrigger>
                <SelectContent>
                  {[...Array(8)].map((_, i) => <SelectItem key={i+1} value={String(i+1)}>{i+1} Guest{i > 0 ? 's' : ''}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
                <div>
                   <label className="text-sm font-medium">Date</label>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="outline" className="w-full justify-start text-left font-normal">
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {selectedDate ? format(selectedDate, "PPP") : <span>Pick a date</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={selectedDate} onSelect={setSelectedDate} initialFocus disabled={(date) => date < startOfDay(new Date())} /></PopoverContent>
                    </Popover>
                </div>
                <div>
                    <label className="text-sm font-medium">Time</label>
                    <Select value={selectedTime} onValueChange={setSelectedTime} disabled={!selectedDate}>
                        <SelectTrigger><SelectValue placeholder="Select time" /></SelectTrigger>
                        <SelectContent>
                        {timeSlots.map(time => <SelectItem key={time} value={time}>{format(new Date(`1970-01-01T${time}`), "p")}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>
        </div>

        {selectedTime && (
            <div className="pt-4">
                <h4 className="font-semibold text-md mb-2">Available Tables</h4>
                {loadingBookings ? (
                    <div className="flex items-center justify-center h-20"><Loader2 className="animate-spin" /></div>
                ) : tablesToShow.length > 0 ? (
                    <div className="space-y-2">
                        {tablesToShow.map(table => (
                            <Button key={table.id} variant="secondary" className="w-full justify-between" onClick={() => handleBooking(table)} disabled={isSubmitting}>
                                <span><Users className="mr-2 h-4 w-4 inline" />{table.name} (Seats {table.capacity})</span>
                                {isSubmitting ? <Loader2 className="animate-spin" /> : "Book Now"}
                            </Button>
                        ))}
                    </div>
                ) : (
                    <Alert variant="destructive">
                        <AlertTitle>Fully Booked</AlertTitle>
                        <AlertDescription>No tables are available for the selected time and party size. Please try another slot.</AlertDescription>
                    </Alert>
                )}
            </div>
        )}
      </CardContent>
    </Card>
  );
}
