import React from 'react';
import { Icons } from '../constants';
import { BulkLookupColumn, MatchLogic } from '../types';

interface BulkSearchProps {
  onSearch: (identifiers: string[], column: BulkLookupColumn, logic: MatchLogic) => void;
  inputText: string;
  setInputText: (val: string) => void;
  column: BulkLookupColumn;
  setColumn: (val: BulkLookupColumn) => void;
  logic: MatchLogic;
  setLogic: (val: MatchLogic) => void;
}

const BulkSearch: React.FC<BulkSearchProps> = ({ 
  onSearch, 
  inputText, 
  setInputText, 
  column, 
  setColumn, 
  logic, 
  setLogic 
}) => {

  const handleProcess = () => {
    const rawList = inputText.split(/[\n,;]/);
    const cleanedList = rawList
      .map(item => item.trim())
      .filter(item => item.length > 0);
    
    onSearch(cleanedList, column, logic);
  };

  const handleClear = () => {
    setInputText('');
    onSearch([], column, logic);
  };

  return (
    <div className="bg-white p-4 md:p-6 rounded-xl shadow-sm border border-slate-200">
      <div className="flex items-center gap-2 mb-4 md:mb-6 border-b border-slate-100 pb-4">
        <Icons.ClipboardList className="w-4 h-4 md:w-5 md:h-5 text-blue-600" />
        <h3 className="font-bold text-slate-800 text-sm md:text-base">Bulk Filter Console</h3>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6 mb-4 md:mb-6">
        <div className="space-y-1.5">
          <label className="text-[9px] md:text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">1. Lookup Target Column</label>
          <select
            value={column}
            onChange={(e) => setColumn(e.target.value as BulkLookupColumn)}
            className="w-full px-3 py-2 md:py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs md:text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all font-medium"
          >
            <option value="SalesOrderDeliveryCode">SalesOrderDeliveryCode - B</option>
            <option value="Production Order">Production Order - K</option>
            <option value="Sales Document">Sales Document - L</option>
            <option value="Customer Code">Customer Code - Q</option>
            <option value="Sub Brand">Sub Brand - T</option>
            <option value="Customer PO Reference">Customer PO Reference - C</option>
            <option value="Anything">Anything (Global Search)</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-[9px] md:text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">2. Match Strategy</label>
          <select
            value={logic}
            onChange={(e) => setLogic(e.target.value as MatchLogic)}
            className="w-full px-3 py-2 md:py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs md:text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all font-medium"
          >
            <option value="Standard">Standard Match (Exact)</option>
            <option value="LogicA">Logic A: Partial/Contains Match</option>
            <option value="LogicB">Logic B: Processed Exact Match (Best for B)</option>
          </select>
        </div>
      </div>
      
      <p className="text-[11px] md:text-sm text-slate-500 mb-3 md:mb-4">
        Paste identifiers below. spaces will be removed automatically.
      </p>

      <div className="space-y-4">
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Example:&#10;CCEFM-CCEO201566-20-1&#10;FB250006969"
          className="w-full h-32 md:h-48 px-3 md:px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs md:text-sm font-mono focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder:text-slate-300"
        ></textarea>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex flex-col gap-1">
            {logic === 'LogicB' && column === 'SalesOrderDeliveryCode' && (
              <span className="inline-block self-start text-[8px] md:text-[9px] px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded font-bold uppercase">
                SO extraction active
              </span>
            )}
            <span className="text-[9px] md:text-xs text-slate-400 font-medium italic">
              * Multiple identifiers (newline or comma)
            </span>
          </div>
          <div className="flex gap-2 md:gap-3 w-full sm:w-auto">
            <button
              onClick={handleClear}
              className="flex-1 sm:flex-none px-4 py-2 text-xs md:text-sm font-semibold text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
            >
              Clear
            </button>
            <button
              onClick={handleProcess}
              className="flex-1 sm:flex-none px-6 py-2 md:py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs md:text-sm font-semibold rounded-lg shadow-md shadow-blue-100 flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <Icons.Search className="w-4 h-4" />
              Fetch Details
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BulkSearch;