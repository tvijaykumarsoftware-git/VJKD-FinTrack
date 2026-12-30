import { useState } from 'react';

const getValue = (row, field) => field.split('.').reduce((value, key) => value?.[key], row);

export function useTableData(rows, searchableFields, filterField) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filteredRows = rows.filter((row) => {
    const matchesSearch = searchableFields.some((field) => String(getValue(row, field) ?? '').toLowerCase().includes(search.trim().toLowerCase()));
    const matchesFilter = !filter || String(getValue(row, filterField) ?? '') === filter;
    return matchesSearch && matchesFilter;
  });
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const currentPage = Math.min(page, pageCount);

  return {
    search,
    setSearch: (value) => { setSearch(value); setPage(1); },
    filter,
    setFilter: (value) => { setFilter(value); setPage(1); },
    page: currentPage,
    setPage,
    pageSize,
    setPageSize: (value) => { setPageSize(Number(value)); setPage(1); },
    pageCount,
    filteredRows,
    pageRows: filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    filterOptions: [...new Set(rows.map((row) => String(getValue(row, filterField) ?? '')).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
  };
}

export function TableToolbar({ table, filterLabel }) {
  return (
    <div className="table-toolbar">
      <label className="table-search">
        <span>Search</span>
        <input type="search" value={table.search} onChange={(event) => table.setSearch(event.target.value)} placeholder="Search table..." />
      </label>
      <label className="table-filter">
        <span>Filter by {filterLabel}</span>
        <select value={table.filter} onChange={(event) => table.setFilter(event.target.value)}>
          <option value="">All</option>
          {table.filterOptions.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      </label>
    </div>
  );
}

export function TablePagination({ table }) {
  const firstItem = table.filteredRows.length ? (table.page - 1) * table.pageSize + 1 : 0;
  const lastItem = Math.min(table.page * table.pageSize, table.filteredRows.length);

  return (
    <div className="table-pagination">
      <span>{firstItem}-{lastItem} of {table.filteredRows.length}</span>
      <label>
        <span>Rows per page</span>
        <select value={table.pageSize} onChange={(event) => table.setPageSize(event.target.value)}>
          {[10, 25, 50].map((size) => <option key={size} value={size}>{size}</option>)}
        </select>
      </label>
      <button type="button" disabled={table.page <= 1} onClick={() => table.setPage(table.page - 1)}>Previous</button>
      <span>Page {table.page} of {table.pageCount}</span>
      <button type="button" disabled={table.page >= table.pageCount} onClick={() => table.setPage(table.page + 1)}>Next</button>
    </div>
  );
}
