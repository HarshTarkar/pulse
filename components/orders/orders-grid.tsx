"use client";

import { flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { defaultRangeExtractor, useVirtualizer, type Range } from "@tanstack/react-virtual";
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { SortKey, SortState } from "@/lib/order-params";
import type { Order } from "@/lib/types";
import { cn } from "@/lib/utils";
import { GRID_TEMPLATE, orderColumns, SORTABLE_ASC_FIRST } from "./columns";

export const ROW_HEIGHT = 56;
const HEADER_HEIGHT = 40;
/** Start fetching the next page when this close to the end of the loaded rows. */
const PREFETCH_ROWS = 50;

type Props = {
  rows: Order[];
  total: number;
  /** Identifies the filter/sort view being displayed; a change resets scroll. */
  viewKey: string;
  sort: SortState;
  onSortChange: (sort: SortState) => void;
  onOpen: (order: Order) => void;
  onEndReached: () => void;
};

export function OrdersGrid({
  rows,
  total,
  viewKey,
  sort,
  onSortChange,
  onOpen,
  onEndReached,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const shouldFocus = useRef(false);

  // Roving tabindex: exactly one row is in the tab order at a time.
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeView, setActiveView] = useState(viewKey);
  if (viewKey !== activeView) {
    setActiveView(viewKey);
    setActiveIndex(0);
  }

  // TanStack Table owns the column model; sorting itself happens on the server.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: rows,
    columns: orderColumns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (order) => order.id,
    manualSorting: true,
  });
  const tableRows = table.getRowModel().rows;

  // Always render the active row, even when scrolled far away, so the grid
  // never loses its tab stop (or the focused element) to virtualization.
  const rangeExtractor = useCallback(
    (range: Range) => {
      const indexes = new Set(defaultRangeExtractor(range));
      if (activeIndex < range.count) indexes.add(activeIndex);
      return [...indexes].sort((a, b) => a - b);
    },
    [activeIndex],
  );

  const virtualizer = useVirtualizer({
    count: tableRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
    rangeExtractor,
    // Rows start below the sticky header, and scrollToIndex must not hide
    // a row underneath it.
    scrollMargin: HEADER_HEIGHT,
    scrollPaddingStart: HEADER_HEIGHT,
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [viewKey]);

  const lastVisible = virtualizer.range?.endIndex ?? 0;
  useEffect(() => {
    if (lastVisible >= rows.length - PREFETCH_ROWS) onEndReached();
  }, [lastVisible, rows.length, onEndReached]);

  // Move DOM focus after the newly active row has rendered.
  useEffect(() => {
    if (!shouldFocus.current) return;
    shouldFocus.current = false;
    scrollRef.current
      ?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
      ?.focus({ preventScroll: true });
  }, [activeIndex]);

  const moveTo = (index: number) => {
    const next = Math.max(0, Math.min(rows.length - 1, index));
    if (next === activeIndex) return;
    shouldFocus.current = true;
    setActiveIndex(next);
    virtualizer.scrollToIndex(next);
  };

  const onRowKeyDown = (event: KeyboardEvent, order: Order) => {
    const viewport = (scrollRef.current?.clientHeight ?? 0) - HEADER_HEIGHT;
    const page = Math.max(1, Math.floor(viewport / ROW_HEIGHT) - 1);
    const targets: Record<string, number> = {
      ArrowDown: activeIndex + 1,
      ArrowUp: activeIndex - 1,
      PageDown: activeIndex + page,
      PageUp: activeIndex - page,
      Home: 0,
      End: rows.length - 1,
    };
    if (event.key in targets) {
      event.preventDefault();
      moveTo(targets[event.key]);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen(order);
    }
  };

  const toggleSort = (key: SortKey) => {
    const desc = sort.key === key ? !sort.desc : !SORTABLE_ASC_FIRST.has(key);
    onSortChange({ key, desc });
  };

  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto">
      <div
        role="grid"
        aria-label="Orders"
        aria-describedby="orders-grid-help"
        aria-rowcount={total + 1}
        aria-colcount={orderColumns.length}
        aria-readonly
        className="min-w-[56rem] text-sm"
      >
        <div role="rowgroup" className="bg-card sticky top-0 z-10">
          {table.getHeaderGroups().map((group) => (
            <div
              key={group.id}
              role="row"
              aria-rowindex={1}
              className={cn("grid border-b", GRID_TEMPLATE)}
              style={{ height: HEADER_HEIGHT }}
            >
              {group.headers.map((header) => {
                const canSort = header.column.columnDef.enableSorting !== false;
                const active = sort.key === header.column.id;
                const Icon = !active ? ChevronsUpDownIcon : sort.desc ? ArrowDownIcon : ArrowUpIcon;
                const label = flexRender(header.column.columnDef.header, header.getContext());
                return (
                  <div
                    key={header.id}
                    role="columnheader"
                    aria-sort={active ? (sort.desc ? "descending" : "ascending") : undefined}
                    className="text-muted-foreground flex items-center px-3 text-xs font-medium last:justify-end"
                  >
                    {canSort ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(header.column.id as SortKey)}
                        className={cn(
                          "hover:text-foreground focus-visible:ring-ring -mx-1.5 flex items-center gap-1 rounded-md px-1.5 py-1 outline-none focus-visible:ring-2",
                          active && "text-foreground",
                        )}
                      >
                        {label}
                        <Icon className="size-3.5" aria-hidden />
                      </button>
                    ) : (
                      label
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* A tall spacer gives the scrollbar its size; only visible rows exist in the DOM. */}
        <div role="rowgroup" className="relative" style={{ height: virtualizer.getTotalSize() }}>
          {virtualizer.getVirtualItems().map((item) => {
            const row = tableRows[item.index];
            return (
              <div
                key={row.id}
                role="row"
                data-index={item.index}
                aria-rowindex={item.index + 2}
                tabIndex={item.index === activeIndex ? 0 : -1}
                onClick={() => {
                  setActiveIndex(item.index);
                  onOpen(row.original);
                }}
                onFocus={() => setActiveIndex(item.index)}
                onKeyDown={(e) => onRowKeyDown(e, row.original)}
                className={cn(
                  "hover:bg-muted/60 focus-visible:bg-accent focus-visible:ring-ring absolute inset-x-0 top-0 grid cursor-pointer border-b outline-none focus-visible:ring-2 focus-visible:ring-inset",
                  GRID_TEMPLATE,
                )}
                style={{
                  height: ROW_HEIGHT,
                  transform: `translateY(${item.start - HEADER_HEIGHT}px)`,
                }}
              >
                {row.getVisibleCells().map((cell) => (
                  <div
                    key={cell.id}
                    role="gridcell"
                    className="flex min-w-0 items-center px-3 last:justify-end"
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
      <p id="orders-grid-help" className="sr-only">
        Use the up and down arrow keys, Page Up, Page Down, Home and End to move between orders.
        Press Enter to open an order.
      </p>
    </div>
  );
}
