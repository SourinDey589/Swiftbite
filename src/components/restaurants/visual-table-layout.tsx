
"use client";

import type { Order, Table } from "@/types";
import { cn } from "@/lib/utils";
import { Armchair, Circle } from "lucide-react";

interface VisualTableLayoutProps {
  tables: Table[];
  orders: Order[];
}

type TableStatus = "available" | "occupied" | "billed";

const getTableStatus = (tableId: string, orders: Order[]): TableStatus => {
  const relevantOrder = orders.find(
    (order) =>
      order.tableId === tableId &&
      order.status !== "delivered" &&
      order.status !== "cancelled"
  );

  if (!relevantOrder) {
    // Check if it was recently billed
    const billedOrder = orders.find(
      (order) => order.tableId === tableId && order.status === "delivered"
    );
    if (billedOrder) return "billed";
    return "available";
  }

  return "occupied";
};

const statusStyles: Record<TableStatus, string> = {
  available: "bg-gray-200 border-gray-400",
  occupied: "bg-orange-400 border-orange-600",
  billed: "bg-green-400 border-green-600",
};

const statusText: Record<TableStatus, string> = {
  available: "text-gray-500",
  occupied: "text-orange-800",
  billed: "text-green-800",
};

export function VisualTableLayout({ tables, orders }: VisualTableLayoutProps) {

  const renderChairs = (capacity: number) => {
    const chairs = [];
    // Simple logic to place chairs around a rectangle
    const topBottomCount = Math.ceil(capacity / 2);
    const sideCount = Math.floor((capacity - (topBottomCount * 2 - 2))/2);
    
    // Top chairs
    for (let i = 0; i < topBottomCount; i++) {
      chairs.push(
        <Circle key={`top-${i}`} className="h-4 w-4 fill-current absolute -top-2" style={{ left: `${(i + 0.5) * (100 / topBottomCount)}%`, transform: 'translateX(-50%)' }} />
      );
    }
    // Bottom chairs
    for (let i = 0; i < topBottomCount; i++) {
        chairs.push(
            <Circle key={`bottom-${i}`} className="h-4 w-4 fill-current absolute -bottom-2" style={{ left: `${(i + 0.5) * (100 / topBottomCount)}%`, transform: 'translateX(-50%)' }} />
        );
    }

    return chairs;
  };

  return (
    <div className="p-4 bg-gray-50 rounded-lg border border-dashed min-h-[600px]">
       <div className="flex justify-end gap-4 mb-4">
        <div className="flex items-center gap-2 text-sm"><div className="h-3 w-3 rounded-full bg-gray-400 border border-gray-500" /> Available</div>
        <div className="flex items-center gap-2 text-sm"><div className="h-3 w-3 rounded-full bg-orange-400 border border-orange-600" /> Occupied</div>
        <div className="flex items-center gap-2 text-sm"><div className="h-3 w-3 rounded-full bg-green-400 border border-green-600" /> Billed</div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-x-8 gap-y-12 p-8">
        {tables.map((table) => {
          const status = getTableStatus(table.id, orders);
          const tableColor = statusStyles[status];
          const textColor = statusText[status];

          return (
            <div key={table.id} className="relative flex flex-col items-center justify-center p-4">
              <div className={cn("relative w-32 h-20 rounded-lg border-2 flex items-center justify-center", tableColor)}>
                <div className={cn("text-center font-bold", textColor)}>
                  <p className="text-lg">{table.name}</p>
                  <p className="text-xs flex items-center justify-center gap-1">
                    <Armchair className="h-3 w-3" /> {table.capacity}
                  </p>
                </div>
                <div className={cn("text-white", textColor)}>
                    {renderChairs(table.capacity)}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
