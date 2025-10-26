
"use client";

import { useEffect, useState } from "react";
import { doc, onSnapshot, Timestamp } from "firebase/firestore";
import { firestore } from "@/lib/firebase-config";
import type { Order } from "@/types";
import { useAuth } from "./use-auth";

export function useOrder(orderId: string) {
  const { user, isAdmin } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId || !user) {
        setLoading(false);
        return;
    }

    setLoading(true);
    const orderDocRef = doc(firestore, "orders", orderId);

    const unsubscribe = onSnapshot(
      orderDocRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          const fetchedOrder = {
            ...data,
            id: docSnap.id,
            orderDate: (data.orderDate as Timestamp).toDate(),
            updatedAt: data.updatedAt ? (data.updatedAt as Timestamp).toDate() : undefined,
          } as Order;

          // Security check: only allow the user who placed the order or an admin to view it.
          if (fetchedOrder.userId === user.uid || isAdmin) {
            setOrder(fetchedOrder);
            setError(null);
          } else {
            setError("You do not have permission to view this order.");
            setOrder(null);
          }
        } else {
          setError("Order not found.");
          setOrder(null);
        }
        setLoading(false);
      },
      (err) => {
        console.error("useOrder hook error:", err);
        setError("Failed to fetch order data.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [orderId, user, isAdmin]);

  return { order, loading, error };
}
