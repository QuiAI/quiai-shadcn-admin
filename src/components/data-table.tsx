import { type ColumnDef, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { cn } from '@/sdk'

export interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  isLoading?: boolean
  isError?: boolean
  onRetry?: () => void
  emptyText?: string
  testId?: string
  className?: string
}

export function DataTable<TData, TValue>({
  columns,
  data,
  isLoading = false,
  isError = false,
  onRetry,
  emptyText = '暂无数据',
  testId = 'data-table',
  className,
}: DataTableProps<TData, TValue>) {
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  if (isError) {
    return (
      <div
        data-testid={`${testId}-error`}
        className="rounded-md border border-destructive/40 bg-muted p-6 text-center text-sm"
      >
        <p className="text-destructive">数据加载失败</p>
        {onRetry && (
          <button
            type="button"
            data-testid={`${testId}-retry`}
            onClick={onRetry}
            className="mt-3 rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground"
          >
            重新加载
          </button>
        )}
      </div>
    )
  }

  return (
    <div
      data-testid={testId}
      className={cn('overflow-x-auto rounded-md border border-border', className)}
    >
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-muted text-muted-foreground">
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id} className="border-b border-border">
              {hg.headers.map((header) => (
                <th key={header.id} className="px-4 py-2.5 font-medium">
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {isLoading ? (
            <tr data-testid={`${testId}-loading`}>
              <td colSpan={columns.length} className="px-4 py-8 text-center text-muted-foreground">
                加载中...
              </td>
            </tr>
          ) : table.getRowModel().rows.length === 0 ? (
            <tr data-testid={`${testId}-empty`}>
              <td colSpan={columns.length} className="px-4 py-8 text-center text-muted-foreground">
                {emptyText}
              </td>
            </tr>
          ) : (
            table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="border-b border-border last:border-b-0 hover:bg-muted/50">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-2.5">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
