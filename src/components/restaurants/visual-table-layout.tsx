
"use client";

import type { Order, Table, OrderStatus } from "@/types";
import { cn } from "@/lib/utils";
import { Armchair, Circle, CookingPot, CheckCircle, Package } from "lucide-react";

interface VisualTableLayoutProps {
  tables: Table[];
  orders: Order[];
}

type TableDisplayStatus = "available" | "occupied-preparing" | "occupied-served" | "billed";

interface TableInfo {
    status: TableDisplayStatus;
    orderStatus?: OrderStatus;
}

const getTableInfo = (tableId: string, orders: Order[]): TableInfo => {
  const activeOrder = orders.find(
    (order) =>
      order.tableId === tableId &&
      order.status !== "delivered" &&
      order.status !== "cancelled"
  );

  if (!activeOrder) {
    const recentlyBilledOrder = orders.find(
      (order) => order.tableId === tableId && order.status === "delivered"
    );
    if (recentlyBilledOrder) {
        return { status: "billed", orderStatus: "delivered" };
    }
    return { status: "available" };
  }

  // If there's an active order, determine its state
  switch (activeOrder.status) {
    case 'pending':
    case 'confirmed':
    case 'preparing':
      return { status: "occupied-preparing", orderStatus: activeOrder.status };
    case 'ready_for_pickup': // Let's interpret this as "served" for dine-in
      return { status: "occupied-served", orderStatus: activeOrder.status };
    default:
      // Other statuses like out_for_delivery aren't relevant for dine-in
      return { status: "available" };
  }
};

const statusStyles: Record<TableDisplayStatus, string> = {
  available: "bg-gray-200 border-gray-400 text-gray-600",
  "occupied-preparing": "bg-orange-400 border-orange-600 text-orange-800",
  "occupied-served": "bg-blue-400 border-blue-600 text-blue-800",
  billed: "bg-green-400 border-green-600 text-green-800",
};

const StatusIcon = ({ status }: { status?: OrderStatus }) => {
    switch (status) {
        case 'preparing':
            return <CookingPot className="h-4 w-4" />;
        case 'ready_for_pickup': // Served
            return <CheckCircle className="h-4 w-4" />;
        case 'delivered': // Billed
            return <Package className="h-4 w-4" />;
        default:
            return null;
    }
}

export function VisualTableLayout({ tables, orders }: VisualTableLayoutProps) {

  const renderChairs = (capacity: number) => {
    const chairs = [];
    const topBottomCount = Math.ceil(capacity / 2);
    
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
       <div className="flex justify-end gap-4 mb-4 flex-wrap">
        <div className="flex items-center gap-2 text-sm"><div className="h-3 w-3 rounded-full bg-gray-200 border border-gray-400" /> Available</div>
        <div className="flex items-center gap-2 text-sm"><div className="h-3 w-3 rounded-full bg-orange-400 border border-orange-600" /> Preparing</div>
        <div className="flex items-center gap-2 text-sm"><div className="h-3 w-3 rounded-full bg-blue-400 border border-blue-600" /> Served</div>
        <div className="flex items-center gap-2 text-sm"><div className="h-3 w-3 rounded-full bg-green-400 border border-green-600" /> Billed</div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-x-8 gap-y-12 p-8">
        {tables.map((table) => {
          const { status, orderStatus } = getTableInfo(table.id, orders);
          const tableStyles = statusStyles[status];

          return (
            <div key={table.id} className="relative flex flex-col items-center justify-center p-4">
              <div className={cn("relative w-32 h-20 rounded-lg border-2 flex items-center justify-center transition-all duration-300", tableStyles)}>
                <div className="text-center font-bold">
                  <p className="text-lg">{table.name}</p>
                   {orderStatus ? (
                    <div className="text-xs flex items-center justify-center gap-1 capitalize">
                        <StatusIcon status={orderStatus} />
                        {orderStatus === 'ready_for_pickup' ? 'Served' : orderStatus}
                    </div>
                  ) : (
                    <p className="text-xs flex items-center justify-center gap-1">
                        <Armchair className="h-3 w-3" /> {table.capacity} Seats
                    </p>
                  )}
                </div>
                <div className="text-white">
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
