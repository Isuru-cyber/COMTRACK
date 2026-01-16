
import React, { useState, useMemo } from 'react';
import { DataRow, COLUMN_KEYS, ColumnConfig } from '../types';

interface DataTableProps {
  rows: DataRow[];
  columnSettings?: Record<string, ColumnConfig>;
}

type SortConfig = {
  key: string;
  direction: 'asc' | 'desc' | null;
};

const DataTable: React.FC<DataTableProps> = ({ rows, columnSettings }) => {
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: '', direction: null });
  const [headerFilters, setHeaderFilters] = useState<Record<string, string>>({});

  // Mobile responsive widths
  const NO_WIDTH = 50; 
  const SO_WIDTH = 180; 

  const visibleKeys = COLUMN_KEYS.filter(key => !columnSettings || columnSettings[key]?.visible !== false);

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' | null = 'asc';
    if (sortConfig.key === key) {
      if (sortConfig.direction === 'asc') direction = 'desc';
      else if (sortConfig.direction === 'desc') direction = null;
    }
    setSortConfig({ key: direction ? key : '', direction });
  };

  const handleFilterChange = (key: string, value: string) => {
    setHeaderFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const filteredAndSortedRows = useMemo(() => {
    let result = [...rows];

    // 1. Apply Header Filters
    Object.keys(headerFilters).forEach(key => {
      const filterVal = headerFilters[key].toLowerCase();
      if (filterVal) {
        result = result.filter(row => 
          String(row[key] || "").toLowerCase().includes(filterVal)
        );
      }
    });

    // 2. Apply Sorting
    if (sortConfig.key && sortConfig.direction) {
      result.sort((a, b) => {
        const valA = a[sortConfig.key];
        const valB = b[sortConfig.key];

        if (valA === valB) return 0;
        if (valA === null || valA === undefined) return 1;
        if (valB === null || valB === undefined) return -1;

        // Numeric Sort
        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortConfig.direction === 'asc' ? valA - valB : valB - valA;
        }

        // String Sort
        const strA = String(valA).toLowerCase();
        const strB = String(valB).toLowerCase();
        return sortConfig.direction === 'asc' 
          ? strA.localeCompare(strB) 
          : strB.localeCompare(strA);
      });
    }

    return result;
  }, [rows, sortConfig, headerFilters]);

  const getColStyle = (key: string) => {
    const setting = columnSettings?.[key];
    const align = setting?.align || 'text-center';
    let width = setting?.width === 'auto' ? 'auto' : (setting?.width || '120px');
    
    if (key === "No") width = `${NO_WIDTH}px`;
    if (key === "SalesOrderDeliveryCode") width = `${SO_WIDTH}px`;

    return { align, width };
  };

  const formatValue = (key: string, value: any) => {
    if (value === null || value === undefined || value === "") return '-';
    const numericCols = ["SO Del. Qty", "Net Value", "FG Transit Qty", "FG Ready Qty (A)", "FG Ready Qty (P)"];
    if (numericCols.includes(key) && typeof value === 'number') {
      return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
    }
    return String(value);
  };

  const getCellClass = (key: string, value: any) => {
    const { align } = getColStyle(key);
    let base = `px-3 md:px-4 py-2 md:py-3 text-[10px] md:text-[11px] border-r border-slate-100 last:border-0 ${align} whitespace-nowrap transition-colors `;
    
    if (key === "No") {
      base += "font-bold text-slate-400 bg-white sticky left-0 z-20 border-r-2 border-slate-200 ";
    }
    if (key === "SalesOrderDeliveryCode") {
      base += "font-bold text-blue-600 bg-white sticky z-20 border-r-2 border-slate-200 ";
    }
    
    let colorClass = "text-slate-700";
    if (typeof value === 'number' && value > 0) {
      if (key === "FG Ready Qty (A)") colorClass = "text-green-800 bg-green-50 font-bold";
      else if (key === "FG Transit Qty") colorClass = "text-orange-800 bg-orange-50 font-bold";
      else if (key === "FG Ready Qty (P)") colorClass = "text-red-800 bg-red-50 font-bold";
      else colorClass = "text-slate-800 font-mono";
    }
    if (key === "SalesOrderDeliveryCode") colorClass = "text-blue-600 font-bold";
    
    return `${base} ${colorClass}`;
  };

  if (rows.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No data loaded</p>
      </div>
    );
  }

  return (
    <div className="w-full relative overflow-x-auto custom-scrollbar touch-pan-x">
      <table className="w-max min-w-full border-separate border-spacing-0">
        <thead className="sticky top-0 z-[60]">
          <tr className="bg-slate-800 text-white uppercase text-[9px] md:text-[10px] font-bold tracking-wider">
            {visibleKeys.map((key) => {
              const { align, width } = getColStyle(key);
              const isFixedNo = key === "No";
              const isFixedSO = key === "SalesOrderDeliveryCode";
              const isSorted = sortConfig.key === key;
              
              const thStyle: React.CSSProperties = {
                width, minWidth: width, maxWidth: width,
                left: isFixedNo ? '0px' : isFixedSO ? `${NO_WIDTH}px` : 'auto',
                position: (isFixedNo || isFixedSO) ? 'sticky' : 'relative',
                zIndex: (isFixedNo || isFixedSO) ? 75 : 10
              };

              return (
                <th 
                  key={key} 
                  style={thStyle}
                  className={`px-3 md:px-4 pt-3 md:pt-4 pb-2 ${align} border-r border-slate-700 whitespace-nowrap overflow-visible bg-slate-800`}
                >
                  <div 
                    className="flex items-center justify-center gap-1 cursor-pointer hover:text-blue-300 transition-colors mb-2 select-none"
                    onClick={() => handleSort(key)}
                  >
                    <span className="truncate">{key}</span>
                    <span className="flex-shrink-0 w-3 text-blue-400">
                      {isSorted ? (
                        sortConfig.direction === 'asc' ? '↑' : '↓'
                      ) : (
                        <span className="opacity-20 text-[8px]">⇅</span>
                      )}
                    </span>
                  </div>
                  
                  {/* Column Filter Input */}
                  <div className="px-1" onClick={e => e.stopPropagation()}>
                    <input
                      type="text"
                      placeholder="Filter..."
                      value={headerFilters[key] || ""}
                      onChange={(e) => handleFilterChange(key, e.target.value)}
                      className="w-full bg-slate-700/50 border border-slate-600 rounded px-1.5 py-0.5 text-[8px] md:text-[9px] font-medium text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:bg-slate-700 transition-all"
                    />
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="bg-white">
          {filteredAndSortedRows.length === 0 ? (
            <tr>
              <td colSpan={visibleKeys.length} className="py-20 text-center">
                 <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">No records match current filters</p>
              </td>
            </tr>
          ) : (
            filteredAndSortedRows.map((row, idx) => (
              <tr key={idx} className="hover:bg-blue-50/40 transition-colors group">
                {visibleKeys.map((key) => {
                  const { width } = getColStyle(key);
                  const isFixedNo = key === "No";
                  const isFixedSO = key === "SalesOrderDeliveryCode";

                  const tdStyle: React.CSSProperties = {
                    width, minWidth: width, maxWidth: width,
                    left: isFixedNo ? '0px' : isFixedSO ? `${NO_WIDTH}px` : 'auto'
                  };

                  return (
                    <td 
                      key={key} 
                      style={tdStyle}
                      className={getCellClass(key, row[key])}
                    >
                      <div className="truncate">
                        {formatValue(key, row[key])}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default DataTable;
