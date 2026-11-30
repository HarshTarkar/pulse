"use client";

import { ListFilterIcon, SearchIcon, XIcon } from "lucide-react";
import { DateRangePicker } from "@/components/date-range-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useDebouncedInput } from "@/hooks/use-debounced-input";
import { hasActiveFilters, useOrderFilters } from "@/hooks/use-orders";
import { capitalize } from "@/lib/format";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/types";

const toAmount = (value: string) => {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

function AmountInput({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: number | null;
  onCommit: (value: number | null) => void;
}) {
  const [draft, setDraft] = useDebouncedInput(value === null ? "" : String(value), (next) =>
    onCommit(toAmount(next)),
  );
  return (
    <Input
      type="number"
      inputMode="decimal"
      min={0}
      aria-label={`${label} total in dollars`}
      placeholder={`${label} $`}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      className="bg-card w-24"
    />
  );
}

export function OrderFiltersBar() {
  const [filters, setFilters] = useOrderFilters();
  const [search, setSearch] = useDebouncedInput(filters.q, (q) => setFilters({ q }));

  const toggleStatus = (status: OrderStatus, checked: boolean) => {
    const next = ORDER_STATUSES.filter((s) =>
      s === status ? checked : filters.status.includes(s),
    );
    setFilters({ status: next });
  };

  const clearAll = () =>
    setFilters({
      q: null,
      status: null,
      range: null,
      from: null,
      to: null,
      min: null,
      max: null,
    });

  return (
    <div role="search" aria-label="Filter orders" className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-56 flex-1 sm:max-w-xs">
        <SearchIcon
          className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
          aria-hidden
        />
        <Input
          type="search"
          aria-label="Search by order ID, customer or product"
          placeholder="Search orders or customers…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-card pl-8"
        />
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">
            <ListFilterIcon aria-hidden />
            Status
            {filters.status.length > 0 && (
              <Badge variant="secondary" className="ml-1">
                {filters.status.length}
                <span className="sr-only"> selected</span>
              </Badge>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-44">
          <DropdownMenuLabel>Order status</DropdownMenuLabel>
          {ORDER_STATUSES.map((status) => (
            <DropdownMenuCheckboxItem
              key={status}
              checked={filters.status.includes(status)}
              onCheckedChange={(checked) => toggleStatus(status, checked)}
              // Keep the menu open so several statuses can be picked.
              onSelect={(e) => e.preventDefault()}
            >
              {capitalize(status)}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <DateRangePicker
        value={{ range: filters.range, from: filters.from, to: filters.to }}
        onChange={setFilters}
      />

      <AmountInput label="Min" value={filters.min} onCommit={(min) => setFilters({ min })} />
      <AmountInput label="Max" value={filters.max} onCommit={(max) => setFilters({ max })} />

      {hasActiveFilters(filters) && (
        <Button variant="ghost" onClick={clearAll}>
          <XIcon aria-hidden />
          Clear filters
        </Button>
      )}
    </div>
  );
}
