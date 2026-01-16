
import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { DataRow, InstructionRow } from '../types';
import { Icons } from '../constants';

interface InstructionsV2Props {
  dataSheet: DataRow[];
  instructions: InstructionRow[];
  setInstructions: React.Dispatch<React.SetStateAction<InstructionRow[]>>;
}

const InstructionsV2: React.FC<InstructionsV2Props> = ({ dataSheet, instructions, setInstructions }) => {
  const [gridInput, setGridInput] = useState('');
  
  const cleanStr = (val: any): string => {
    if (val === null || val === undefined) return "";
    const s = String(val);
    let result = "";
    for (let i = 0; i < s.length; i++) {
      const charCode = s.charCodeAt(i);
      if (charCode !== 32 && charCode !== 9 && charCode !== 10 && charCode !== 13 && charCode !== 160) {
        result += s[i];
      }
    }
    return result;
  };

  const evaluateFinalStatus = (row: DataRow | null): string => {
    if (!row) return "Not Ready for Invoicing";
    const aw_dispatchPending = Number(row["Dispatch Pending Qty"] || 0);
    const av_invoicePending = Number(row["Invoice Pending Qty"] || 0);
    const au_shippingPending = Number(row["Shipping Pending Qty"] || 0);
    const an_approvedReady = Number(row["FG Ready Qty (A)"] || 0);
    const ao_pendingReady = Number(row["FG Ready Qty (P)"] || 0);
    const aj_transitQty = Number(row["FG Transit Qty"] || 0);
    const bj_remarks = String(row["Remarks"] || "").trim();
    const bm_portalResponse = String(row["Portal Response"] || "").trim();
    const m_salesDocStatus = String(row["SalesDocStatus"] || "").trim().toUpperCase();
    const o_pickingStatus = String(row["Picking Status"] || "").trim().toUpperCase();
    const p_invoiceNum = String(row["Invoice Num"] || "").trim();
    const l_salesDoc = String(row["Sales Document"] || "").trim();
    const n_pickingList = String(row["Picking List"] || "").trim();

    if (aw_dispatchPending > 0 && p_invoiceNum !== "") return "Ready for Dispatch";
    if (av_invoicePending > 0) return "Ready for Invoicing";
    if (o_pickingStatus === "COMPLETE" && au_shippingPending > 0) {
      if (bj_remarks !== "") return "Ready for Definitive / Error";
      return "Ready for Definitive";
    }
    if (m_salesDocStatus === "ENTERED" && bm_portalResponse === "") return "Separation Pending";
    if (bm_portalResponse !== "") return "Mismatch";
    if ((l_salesDoc !== "" && n_pickingList === "") || (an_approvedReady > 0 && l_salesDoc === "")) return "Picking List Pending";
    if (ao_pendingReady > 0) return "Approval Pending";
    if (aj_transitQty > 0) return "In Transit";
    return "Not Ready for Invoicing";
  };

  const parsedLines = useMemo(() => {
    if (!gridInput.trim()) return [];
    return gridInput.split('\n').filter(line => line.trim().length > 0).map(line => {
      // Split by Tab (Standard Excel Copy/Paste format)
      const columns = line.split('\t');
      return {
        so: columns[0]?.trim() || "",
        po: columns[1]?.trim() || ""
      };
    });
  }, [gridInput]);

  const handleProcess = () => {
    if (parsedLines.length === 0) return;

    const processed: InstructionRow[] = parsedLines.flatMap((entry) => {
      const { so: rawSO, po: rawPO } = entry;

      const baseInst: InstructionRow = {
        Date: new Date().toISOString(),
        CustomerCode: "MANUAL",
        CRE: "MANUAL",
        SalesOrder: rawSO,
        ProductionOrder: rawPO,
        InstructionTime: "",
        Location: "",
      };

      const cleanSO_Input = cleanStr(rawSO).toLowerCase();
      const cleanPO_Input = cleanStr(rawPO).toLowerCase();

      // Strict Dual-Key Matching
      const matches = dataSheet.filter(d => {
        const dSO = cleanStr(d["SalesOrderDeliveryCode"]).toLowerCase();
        const dPO = cleanStr(d["Production Order"]).toLowerCase();
        
        const soMatch = rawSO ? (dSO === cleanSO_Input || dSO.includes(cleanSO_Input) || cleanSO_Input.includes(dSO)) : true;
        const poMatch = rawPO ? (dPO === cleanPO_Input || dPO.includes(cleanPO_Input) || cleanPO_Input.includes(dPO)) : true;

        if (rawSO && rawPO) return soMatch && poMatch;
        return rawSO ? soMatch : poMatch;
      });

      if (matches.length > 0) {
        // Only return matches for the specific PO if provided
        return matches.map(matchRow => ({
          ...baseInst,
          MatchedData: matchRow,
          Status: evaluateFinalStatus(matchRow)
        }));
      } else {
        return [{ ...baseInst, Status: "Not Ready for Invoicing", MatchedData: null }];
      }
    });

    setInstructions(processed);
  };

  const handleClear = () => {
    setGridInput('');
    setInstructions([]);
  };

  const handleDownload = () => {
    if (instructions.length === 0) return;
    const exportData = instructions.map(inst => ({
      'Sales Order': inst.SalesOrder,
      'Production Order': inst.ProductionOrder,
      'Final Process Status': inst.Status,
      'Reference (Inv/SD/PL)': inst.MatchedData ? 
        `${inst.MatchedData["Invoice Num"] || ""} / ${inst.MatchedData["Sales Document"] || ""} / ${inst.MatchedData["Picking List"] || ""}` : "-",
      'Remarks (BJ)': inst.MatchedData?.["Remarks"] || "",
      'Portal Response (BM)': inst.MatchedData?.["Portal Response"] || ""
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Manual_Analysis");
    XLSX.writeFile(wb, `Manual_Status_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const getStatusColor = (status?: string) => {
    switch(status) {
      case "Ready for Dispatch": return "bg-green-100 text-green-800 border-green-200";
      case "Ready for Invoicing": return "bg-blue-100 text-blue-800 border-blue-200";
      case "Ready for Definitive / Error": return "bg-red-50 text-red-700 border-red-200 font-bold";
      case "Ready for Definitive": return "bg-sky-100 text-sky-800 border-sky-200";
      case "Separation Pending": return "bg-amber-100 text-amber-800 border-amber-200";
      case "Mismatch": return "bg-orange-100 text-orange-800 border-orange-300 font-bold";
      case "Picking List Pending": return "bg-slate-100 text-slate-600 border-slate-200";
      case "Approval Pending": return "bg-purple-100 text-purple-800 border-purple-200";
      case "In Transit": return "bg-teal-100 text-teal-800 border-teal-200";
      case "Not Ready for Invoicing": return "bg-slate-50 text-slate-400 border-slate-100 italic";
      default: return "bg-slate-50 text-slate-500 border-slate-200";
    }
  };

  return (
    <div className="space-y-4">
      {/* Excel Style Grid Entry */}
      <div className="bg-white p-4 md:p-6 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between mb-4 md:mb-6 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg text-white">
              <Icons.Table className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm md:text-base uppercase tracking-tight">Manual Instruction Entry (V2)</h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Copy directly from Excel columns</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-4">
             <div className="flex flex-col items-end">
                <span className="text-[9px] font-bold text-slate-400 uppercase">Detection Mode</span>
                <span className="text-[10px] font-bold text-emerald-600 uppercase">Auto-Tab Parsing</span>
             </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="relative group">
            <div className="absolute top-3 left-4 pointer-events-none transition-opacity duration-300 group-focus-within:opacity-0">
               {!gridInput && (
                 <div className="space-y-1">
                    <p className="text-slate-300 font-mono text-xs">SO_CODE_01 [TAB] PO_BATCH_01</p>
                    <p className="text-slate-300 font-mono text-xs">SO_CODE_02 [TAB] PO_BATCH_02</p>
                 </div>
               )}
            </div>
            <textarea
              value={gridInput}
              onChange={(e) => setGridInput(e.target.value)}
              placeholder=" "
              className="w-full h-48 md:h-64 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs md:text-sm font-mono focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all custom-scrollbar leading-relaxed"
              style={{
                backgroundImage: 'linear-gradient(rgba(0,0,0,0.02) 1px, transparent 1px)',
                backgroundSize: '100% 1.5rem'
              }}
            ></textarea>
            
            {parsedLines.length > 0 && (
               <div className="absolute bottom-4 right-4 bg-white/90 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm">
                  <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">
                    {parsedLines.length} Lines Detected
                  </span>
               </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-2">
             <div className="text-[10px] text-slate-400 max-w-sm">
                <span className="font-bold text-slate-500 uppercase">Pro Tip:</span> In Excel, select your <span className="text-slate-700 font-bold">SO</span> and <span className="text-slate-700 font-bold">PO</span> columns side-by-side, Copy (Ctrl+C), and Paste (Ctrl+V) here.
             </div>
             
             <div className="flex gap-3 w-full sm:w-auto">
                <button
                  onClick={handleClear}
                  className="px-6 py-2.5 text-xs md:text-sm font-bold text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all uppercase tracking-wide"
                >
                  Clear Entry
                </button>
                <button
                  onClick={handleProcess}
                  disabled={parsedLines.length === 0}
                  className="flex-1 sm:flex-none px-10 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:cursor-not-allowed text-white text-xs md:text-sm font-bold rounded-lg shadow-lg shadow-blue-100 flex items-center justify-center gap-2 transition-all active:scale-95 uppercase tracking-wider"
                >
                  <Icons.Search className="w-4 h-4" />
                  Run Matching Logic
                </button>
             </div>
          </div>
        </div>
      </div>

      {/* Results Table */}
      {instructions.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="px-4 md:px-6 py-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
            <h2 className="text-[10px] md:text-xs font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2">
                <Icons.ClipboardList className="w-4 h-4 text-blue-600" />
                Instruction Sync Report
            </h2>
            <button 
                onClick={handleDownload}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded-md transition-all flex items-center gap-2 shadow-sm"
            >
                <Icons.Download className="w-3.5 h-3.5" />
                Download CSV
            </button>
          </div>
          
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-separate border-spacing-0">
              <thead>
                <tr className="bg-slate-800 text-white text-[9px] md:text-[10px] uppercase font-bold tracking-wider">
                  <th className="px-4 md:px-6 py-3 md:py-4 border-r border-slate-700 w-[200px] whitespace-nowrap">Input: Sales Order</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 border-r border-slate-700 w-[180px] whitespace-nowrap">Input: Prod Order</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 bg-blue-700 border-r border-blue-600 text-center w-[200px] whitespace-nowrap">Process Status</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 border-r border-slate-700 w-[300px] text-center text-slate-400 font-mono text-[9px] tracking-widest whitespace-nowrap">INV / SD / PL Ref</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 border-r border-slate-700 w-[200px] whitespace-nowrap">Remarks</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 w-[200px] whitespace-nowrap">Portal Response</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {instructions.map((inst, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 md:px-6 py-3 text-[10px] md:text-[11px] text-blue-700 font-bold font-mono truncate max-w-[200px]" title={inst.SalesOrder}>
                      {inst.SalesOrder || "---"}
                    </td>
                    <td className="px-4 md:px-6 py-3 text-[10px] md:text-[11px] text-purple-600 font-bold font-mono truncate max-w-[180px]">
                      {inst.ProductionOrder || "---"}
                    </td>
                    <td className="px-4 md:px-6 py-3 whitespace-nowrap">
                      <div className="flex justify-center">
                        <span className={`px-2 md:px-3 py-1 md:py-1.5 rounded-md text-[9px] md:text-[10px] font-bold border uppercase tracking-wider ${getStatusColor(inst.Status)}`}>
                          {inst.Status}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 md:px-6 py-3 text-[10px] md:text-[11px] font-mono text-slate-600 text-center bg-slate-50/20">
                      {inst.MatchedData ? (
                        <div className="flex items-center justify-center gap-1 md:gap-2">
                          <span className={inst.MatchedData["Invoice Num"] ? "text-emerald-600 font-bold" : "text-slate-300"}>{inst.MatchedData["Invoice Num"] || "---"}</span>
                          <span className="text-slate-200">|</span>
                          <span className={inst.MatchedData["Sales Document"] ? "text-indigo-600 font-bold" : "text-slate-300"}>{inst.MatchedData["Sales Document"] || "---"}</span>
                          <span className="text-slate-200">|</span>
                          <span className={inst.MatchedData["Picking List"] ? "text-amber-600 font-bold" : "text-slate-300"}>{inst.MatchedData["Picking List"] || "---"}</span>
                        </div>
                      ) : (
                        <span className="text-slate-300 italic text-[9px] md:text-[10px] uppercase">No Record Found</span>
                      )}
                    </td>
                    <td className="px-4 md:px-6 py-3 text-[10px] md:text-[11px] text-slate-600">
                       <div className="max-w-[180px] truncate" title={String(inst.MatchedData?.["Remarks"] || "")}>
                         {inst.MatchedData?.["Remarks"] || "---"}
                       </div>
                    </td>
                    <td className="px-4 md:px-6 py-3 text-[10px] md:text-[11px] text-slate-600">
                       <div className="max-w-[180px] truncate" title={String(inst.MatchedData?.["Portal Response"] || "")}>
                         {inst.MatchedData?.["Portal Response"] || "---"}
                       </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-slate-50 px-4 md:px-6 py-3 border-t border-slate-200 flex justify-between items-center">
            <span className="text-[9px] md:text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                {instructions.length} Instructions Verified
            </span>
            <span className="text-[9px] md:text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">
                Unified Column Parsing Active
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default InstructionsV2;
