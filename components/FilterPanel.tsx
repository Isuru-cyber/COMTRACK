import React from 'react';
import { FilterCriteria } from '../types';
import { Icons } from '../constants';

interface FilterPanelProps {
  filters: FilterCriteria;
  setFilters: React.Dispatch<React.SetStateAction<FilterCriteria>>;
  onApply: () => void;
  onClear: () => void;
  isAdvanced?: boolean;
}

const FilterPanel: React.FC<FilterPanelProps> = ({ filters, setFilters, onApply, onClear, isAdvanced }) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target as HTMLInputElement;
    if (type === 'checkbox') {
      const { checked } = e.target as HTMLInputElement;
      setFilters(prev => ({ ...prev, [name]: checked }));
    } else {
      setFilters(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      onApply();
    }
  };

  return (
    <div className="bg-white p-4 md:p-6 rounded-xl shadow-sm border border-slate-200">
      <div className="flex items-center gap-2 mb-4 md:mb-6 border-b border-slate-100 pb-4">
        <Icons.Filter className="w-4 h-4 md:w-5 md:h-5 text-blue-600" />
        <h3 className="font-bold text-slate-800 text-sm md:text-base">{isAdvanced ? 'Advanced Multi-Criteria Filters' : 'Quick Search Filters'}</h3>
      </div>
      
      <div className="space-y-4 md:space-y-6">
        {/* Row 1: Main Text Filters - Responsive Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
          {[
            { label: 'SO Del. Code (B)', name: 'salesOrderDeliveryCode', placeholder: 'Search B...' },
            { label: 'Sales Doc (L)', name: 'salesDocument', placeholder: 'Search L...' },
            { label: 'Prod. Order (K)', name: 'productionOrder', placeholder: 'Search K...' },
            { label: 'Customer PO Ref (C)', name: 'customerPoReference', placeholder: 'Search C...' },
            { label: 'Sub Brand (T)', name: 'subBrand', placeholder: 'Search T...' },
            { label: 'Customer Code (Q)', name: 'customerCode', placeholder: 'Search Q...' }
          ].map((field) => (
            <div key={field.name} className="space-y-1.5">
              <label className="text-[9px] md:text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">{field.label}</label>
              <input
                type="text"
                name={field.name}
                value={(filters as any)[field.name]}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                placeholder={field.placeholder}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              />
            </div>
          ))}
        </div>

        {isAdvanced && (
          <>
            {/* Row 2: Date Range & Toggles - Responsive Stack */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-8 items-end border-t border-slate-50 pt-4">
              <div className="space-y-1.5">
                <label className="text-[9px] md:text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">SO Conf. Date Range (BD)</label>
                <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
                  <div className="w-full">
                    <input
                      type="date"
                      name="soConfDateFrom"
                      value={filters.soConfDateFrom}
                      onChange={handleChange}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                  </div>
                  <span className="text-slate-400 text-[10px] font-bold hidden sm:inline">TO</span>
                  <div className="w-full">
                    <input
                      type="date"
                      name="soConfDateTo"
                      value={filters.soConfDateTo}
                      onChange={handleChange}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-6 items-start sm:items-center">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input
                    type="checkbox"
                    name="ignoreBlankCustomerPoRef"
                    checked={filters.ignoreBlankCustomerPoRef}
                    onChange={handleChange}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-[10px] md:text-xs font-semibold text-slate-600 group-hover:text-slate-900">Ignore Blank PO Ref (C)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input
                    type="checkbox"
                    name="ignoreBlankSoConfDate"
                    checked={filters.ignoreBlankSoConfDate}
                    onChange={handleChange}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-[10px] md:text-xs font-semibold text-slate-600 group-hover:text-slate-900">Ignore Blank SO Date (BD)</span>
                </label>
              </div>
            </div>

            {/* Row 3: True or False Filters - Responsive Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4 border-t border-slate-50 pt-4">
              <div className="space-y-1.5">
                <label className="text-[9px] md:text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">Sales Document (L)</label>
                <select
                  name="hasSalesDocument"
                  value={filters.hasSalesDocument}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                >
                  <option value="all">All Records</option>
                  <option value="true">True (Has Value)</option>
                  <option value="false">False (Is Blank)</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[9px] md:text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">Picking List (N)</label>
                <select
                  name="hasPickingList"
                  value={filters.hasPickingList}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                >
                  <option value="all">All Records</option>
                  <option value="true">True (Has Value)</option>
                  <option value="false">False (Is Blank)</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[9px] md:text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">FG Ready Qty (A)</label>
                <select
                  name="hasFGReadyQtyA"
                  value={filters.hasFGReadyQtyA}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                >
                  <option value="all">All Records</option>
                  <option value="true">True (Qty > 0)</option>
                  <option value="false">False (Qty ≤ 0 / Blank)</option>
                </select>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="flex flex-col sm:flex-row justify-end gap-2 md:gap-3 mt-4 md:mt-6 pt-4 md:pt-6 border-t border-slate-100">
        <button
          onClick={onClear}
          className="w-full sm:w-auto px-6 py-2 text-xs md:text-sm font-semibold text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
        >
          Reset All
        </button>
        <button
          onClick={onApply}
          className="w-full sm:w-auto px-8 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs md:text-sm font-semibold rounded-lg shadow-md shadow-blue-100 flex items-center justify-center gap-2 transition-all active:scale-95"
        >
          <Icons.Search className="w-4 h-4" />
          Apply Filters
        </button>
      </div>
    </div>
  );
};

export default FilterPanel;