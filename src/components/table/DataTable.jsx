import { useEffect, useMemo, useState } from "react"
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatCurrency } from "@/lib/utils"
import { format } from "date-fns"
import { ListFilter, Plus, Search } from "lucide-react"
import { Link } from "react-router-dom"
import ConfirmPayment from "../sales/ConfirmPayment"
import EditSaleDate from "../sales/EditSaleDate"
import ReverseLatestSale from "../sales/ReverseLatestSale"
import UploadReciept from "../sales/UploadReciept"
import ViewReciept from "../sales/ViewReciept"
import Can from "@/components/Auth/Can"
import { Badge } from "@/components/ui/badge"
import { CAPABILITIES } from "@/lib/permissions"
import useUnit from "@/hooks/useUnit"
import { getBusinessSettings } from "@/lib/request"
import {
  getSalePriceRowHighlight,
  parseSalesPriceThreshold,
  salePriceRowClassName,
} from "@/lib/salesPriceHighlight"
import { useSelector } from "react-redux"

const money = (n) => `₦${formatCurrency(n)}`

const numCell = (children) => <span className="num text-foreground">{children}</span>

const moneyPill = (n) => <span className="num text-muted-foreground">{money(n)}</span>

const moneyAccent = (n) => <span className="num font-medium text-foreground">{money(n)}</span>

const STATUS_TONE = { pending: "warning", confirming: "info", confirmed: "success" }

/** Columns shown by default. The rest are one click away under Columns. */
const DEFAULT_HIDDEN = {
  opening_sales: false,
  closing_sales: false,
  opening_kg: false,
  closing_kg: false,
  price: false,
  expected_sales_amount: false,
  uploaded_by: false,
}
const COLUMN_ORDER = [
  "select",
  "sales_date",
  "dispenser",
  "kg_quantity",
  "average_price",
  "amount",
  "profit",
  "status",
  "opening_sales",
  "closing_sales",
  "opening_kg",
  "closing_kg",
  "price",
  "expected_sales_amount",
  "uploaded_by",
  "Action",
]
const VISIBILITY_KEY = "pm-sales-columns"

const readVisibility = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(VISIBILITY_KEY) ?? "null")
    return saved && typeof saved === "object" ? saved : DEFAULT_HIDDEN
  } catch {
    return DEFAULT_HIDDEN
  }
}

const getColumnLabels = (unitLabel) => ({
  select: "#",
  dispenser: "Dispenser",
  opening_sales: "Opening (₦)",
  closing_sales: "Closing (₦)",
  opening_kg: `Open ${unitLabel}`,
  closing_kg: `Close ${unitLabel}`,
  price: "Price",
  average_price: "Avg price",
  kg_quantity: `Qty (${unitLabel})`,
  amount: "Amount",
  expected_sales_amount: "Expected",
  profit: "Profit",
  uploaded_by: "Uploaded by",
  status: "Status",
  sales_date: "Date",
  Action: "Actions",
})

export const buildDataTableColumns = (unitLabel) => [
  {
    id: "select",
    header: "#",
    cell: ({ row }) => (
      <span className="num text-xs text-subtle">{row.index + 1}</span>
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "dispenser",
    header: "Dispenser",
    cell: ({ row }) => (
      <span className="font-medium text-foreground">{row.getValue("dispenser").name}</span>
    ),
  },
  {
    accessorKey: "opening_sales",
    header: "Opening (₦)",
    cell: ({ row }) => moneyPill(row.getValue("opening_sales")),
  },
  {
    accessorKey: "closing_sales",
    header: "Closing (₦)",
    cell: ({ row }) => moneyPill(row.getValue("closing_sales")),
  },
  {
    accessorKey: "opening_kg",
    header: `Open ${unitLabel}`,
    cell: ({ row }) => numCell(row.getValue("opening_kg")),
  },
  {
    accessorKey: "closing_kg",
    header: `Close ${unitLabel}`,
    cell: ({ row }) => numCell(row.getValue("closing_kg")),
  },
  {
    accessorKey: "price",
    header: "Sales price",
    cell: ({ row }) => moneyPill(row.getValue("price").price),
  },
  {
    accessorKey: "average_price",
    header: "Avg price",
    cell: ({ row }) => moneyPill(row.getValue("average_price")),
  },
  {
    accessorKey: "kg_quantity",
    header: `Qty (${unitLabel})`,
    cell: ({ row }) => numCell(row.getValue("kg_quantity")),
  },
  {
    accessorKey: "amount",
    header: "Amount",
    cell: ({ row }) => moneyAccent(row.getValue("amount")),
  },
  {
    accessorKey: "expected_sales_amount",
    header: "Expected",
    cell: ({ row }) => moneyAccent(row.getValue("expected_sales_amount")),
  },
  {
    accessorKey: "profit",
    header: "Profit",
    cell: ({ row }) => moneyAccent(row.getValue("profit")),
  },
  {
    accessorKey: "uploaded_by",
    header: "Uploaded by",
    cell: ({ row }) => <span className="text-slate-600">{row.getValue("uploaded_by")}</span>,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status")
      return (
        <Badge tone={STATUS_TONE[status] ?? "neutral"} dot className="capitalize">
          {status}
        </Badge>
      )
    },
  },
  {
    accessorKey: "sales_date",
    header: "Date",
    cell: ({ row }) => {
      const date = new Date(row.getValue("sales_date"))
      const formattedDate = format(date, "d MMM yyyy")
      return <span className="num whitespace-nowrap text-foreground">{formattedDate}</span>
    },
  },
  {
    accessorKey: "Action",
    header: "Actions",
    cell: ({ row, table }) => {
      const latestIdsByDispenser = table?.options?.meta?.latestIdsByDispenser ?? {}
      const did = String(row.original.dispenser?.id ?? row.original.dispenser_id)
      const latestId = latestIdsByDispenser[did]
      const isLatestForDispenser = String(row.original.id) === String(latestId)

      const locationId = row.original.location_id

      return (
        <div className="flex min-w-max flex-wrap gap-1.5">
          <Can capability={CAPABILITIES.SALES_EDIT_DATE} locationId={locationId}>
            <EditSaleDate sale={row.original} />
          </Can>
          {isLatestForDispenser ? (
            <Can capability={CAPABILITIES.SALES_REVERSE} locationId={locationId}>
              <ReverseLatestSale sale={row.original} />
            </Can>
          ) : null}
          {row.getValue("status") === "pending" && (
            <Can capability={CAPABILITIES.SALES_UPLOAD_RECEIPT} locationId={locationId}>
              <UploadReciept
                salesID={row.original.id}
                businessID={row.original.business_id}
                locationID={row.original.location_id}
              />
            </Can>
          )}
          {row.getValue("status") === "confirming" && (
            <>
              <ViewReciept
                salesID={row.original.id}
                businessID={row.original.business_id}
                LocationID={row.original.location_id}
              />
              <Can capability={CAPABILITIES.SALES_CONFIRM_PAYMENT}>
                <ConfirmPayment
                  salesID={row.original.id}
                  businessID={row.original.business_id}
                  locationID={row.original.location_id}
                />
              </Can>
            </>
          )}
          {row.getValue("status") === "confirmed" && (
            <ViewReciept
              salesID={row.original.id}
              businessID={row.original.business_id}
              locationID={row.original.location_id}
            />
          )}
        </div>
      )
    },
  },
]

export default function DataTable({ data = [], locationId }) {
  const { label } = useUnit()
  const token = useSelector((state) => state.authentication.token)
  const businessId = useSelector((state) => state.authentication.business?.id)
  const [priceThreshold, setPriceThreshold] = useState(0)
  const columns = useMemo(() => buildDataTableColumns(label), [label])
  const columnLabels = useMemo(() => getColumnLabels(label), [label])
  const [reversedArray, setReversedArray] = useState([])

  useEffect(() => {
    if (!token || !businessId) return
    let cancelled = false
    getBusinessSettings(token, businessId).then((res) => {
      if (!cancelled && res.success) {
        setPriceThreshold(parseSalesPriceThreshold(res.data))
      }
    })
    return () => {
      cancelled = true
    }
  }, [token, businessId])

  useEffect(() => {
    setReversedArray([...data].reverse())
  }, [data])

  const latestIdsByDispenser = useMemo(() => {
    const m = {}
    for (const s of data) {
      const did = String(s.dispenser?.id ?? s.dispenser_id)
      if (!(did in m) || Number(s.id) > Number(m[did])) {
        m[did] = s.id
      }
    }
    return m
  }, [data])

  const [sorting, setSorting] = useState([])
  const [columnFilters, setColumnFilters] = useState([])
  const [columnVisibility, setColumnVisibility] = useState(readVisibility)

  useEffect(() => {
    try {
      localStorage.setItem(VISIBILITY_KEY, JSON.stringify(columnVisibility))
    } catch {
      // Column choice just won't persist.
    }
  }, [columnVisibility])
  const [rowSelection, setRowSelection] = useState({})

  const table = useReactTable({
    data: reversedArray,
    columns,
    meta: { latestIdsByDispenser },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
      columnOrder: COLUMN_ORDER,
    },
  })

  const totalRows = table.getFilteredRowModel().rows.length
  const pageIndex = table.getState().pagination.pageIndex
  const pageCount = Math.max(1, table.getPageCount())

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden
          />
          <Input
            placeholder="Filter by date, e.g. 2026-11"
            aria-label="Filter sales by date"
            value={table.getColumn("sales_date")?.getFilterValue() ?? ""}
            onChange={(event) => table.getColumn("sales_date")?.setFilterValue(event.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Can capability={CAPABILITIES.SALES_ADD} locationId={locationId}>
            <Button asChild size="sm">
              <Link to={`/dashboard/location/${locationId}/sales/new`}>
                <Plus aria-hidden />
                Record sale
              </Link>
            </Button>
          </Can>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="sm">
                <ListFilter aria-hidden />
                Columns
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              {table
                .getAllColumns()
                .filter((column) => column.getCanHide())
                .map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    checked={column.getIsVisible()}
                    onCheckedChange={(value) => column.toggleVisibility(!!value)}
                  >
                    {columnLabels[column.id] ?? column.id}
                  </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-warning/40 bg-warning-soft" aria-hidden />
          Average price below the sales price by up to ₦2
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-danger/40 bg-danger-soft" aria-hidden />
          Below the sales price by more than the allowed ₦{formatCurrency(priceThreshold)}
        </span>
      </div>

      <div className="overflow-hidden rounded-lg border border-border">
        <div className="max-h-[min(70vh,720px)] overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-surface-muted">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="hover:bg-transparent">
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => {
                  const listPrice = row.original.price?.price ?? row.original.price?.Price?.price
                  const highlight = getSalePriceRowHighlight(
                    row.original.average_price,
                    listPrice,
                    priceThreshold
                  )
                  return (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    className={salePriceRowClassName(
                      highlight,
                      "transition-colors hover:bg-surface-muted/60"
                    )}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                  )
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-32 text-center text-sm text-muted-foreground">
                    {data.length === 0 ? "No sales recorded yet." : "No sales match your filter."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="num text-sm text-muted-foreground">
          {totalRows} {totalRows === 1 ? "sale" : "sales"}
          <span className="mx-2 text-border-strong">·</span>
          Page {pageIndex + 1} of {pageCount}
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Previous
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
