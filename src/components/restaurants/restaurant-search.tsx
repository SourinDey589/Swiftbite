
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

interface RestaurantSearchProps {
  initialQuery?: string;
  onSearch?: () => void;
}

export function RestaurantSearch({ initialQuery = "", onSearch }: RestaurantSearchProps) {
  const [query, setQuery] = useState(initialQuery);
  const router = useRouter();

  // Sync state with URL search params
  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const encodedQuery = encodeURIComponent(query);
    router.push(`/restaurants?q=${encodedQuery}`);
    if (onSearch) {
      onSearch(); // Close dialog if this function is provided
    }
  };

  return (
    <form onSubmit={handleSearch}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search restaurants or cuisines..."
          className="pl-10 h-12 text-base"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
    </form>
  );
}
