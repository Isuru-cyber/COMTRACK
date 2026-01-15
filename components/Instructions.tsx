import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { DataRow, InstructionRow } from '../types';
import { Icons } from '../constants';

interface InstructionsProps {
  dataSheet: DataRow[];
  instructions: InstructionRow[];
  setInstructions: React.Dispatch<React.SetStateAction<InstructionRow[]>>;
}

interface InstructionFilters {
  date: string;
  customer: string;
  status: string;
}

const Instructions: React.FC<InstructionsProps> = ({ dataSheet, instructions, setInstructions }) => {
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<InstructionFilters>({
    date: '',
    customer: 'All',
    status: 'All',
  });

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

  const formatShortDate = (date: any) => {
    if (!date) return "-";
    let d: Date;
    if (typeof date === 'number') {
      d = new Date((date - 25569) * 86400 * 1000);
    } else {
      d = new Date(date);
    }
    if (isNaN(d.getTime())) return String(date);
    return d.toLocaleDateString('en-GB');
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

  const handleInstructionUpload = (file: File) => {
    setLoading(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const binaryStr = e.target?.result;
      const workbook = XLSX.read(binaryStr, { type: 'binary' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1 });
      const processed: InstructionRow[] = jsonData.slice(1).flatMap((rowArr) => {
        const rawSO = rowArr[3];
        const rawPO = rowArr[4];
        if (!rawSO) return [];
        const baseInst: InstructionRow = {
          Date: rowArr[0],
          CustomerCode: String(rowArr[1] || ""),
          CRE: String(rowArr[2] || ""),
          SalesOrder: String(rawSO).trim(),
          ProductionOrder: String(rawPO || "").trim(),
          InstructionTime: rowArr[5],
          Location: String(rowArr[6] || ""),
        };
        const cleanSO_Ins = cleanStr(baseInst.SalesOrder).toLowerCase();
        const matches = dataSheet.filter(d => {
          const dSO = cleanStr(d["SalesOrderDeliveryCode"]).toLowerCase();
          return dSO === cleanSO_Ins || dSO.includes(cleanSO_Ins) || cleanSO_Ins.includes(dSO);
        });
        if (matches.length > 0) {
          const uniqueSalesDocs = new Map();
          matches.forEach(m => {
            const docKey = String(m["Sales Document"] || "BLANK");
            if (!uniqueSalesDocs.has(docKey)) uniqueSalesDocs.set(docKey, m);
          });
          return Array.from(uniqueSalesDocs.values()).map(matchRow => ({
            ...baseInst,
            MatchedData: matchRow,
            Status: evaluateFinalStatus(matchRow)
          }));
        } else {
          return [{ ...baseInst, Status: "Not Ready for Invoicing", MatchedData: null }];
        }
      });
      setInstructions(processed);
      setLoading(false);
    };
    reader.readAsBinaryString(file);
  };

  const handleDownload = () => {
    if (instructions.length === 0) return;
    const exportData = filteredInstructions.map(inst => ({
      'Date': formatShortDate(inst.Date),
      'Customer': inst.CustomerCode,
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
    XLSX.utils.book_append_sheet(wb, ws, "Instruction_Process_Analysis");
    XLSX.writeFile(wb, `SO_Status_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleClear = () => {
    setInstructions([]);
  };

  const filteredInstructions = useMemo(() => {
    return instructions.filter(i => {
      const matchDate = !filters.date || String(i.Date).toLowerCase().includes(filters.date.toLowerCase());
      const matchCust = filters.customer === 'All' || i.CustomerCode === filters.customer;
      const matchStatus = filters.status === 'All' || i.Status === filters.status;
      return matchDate && matchCust && matchStatus;
    });
  }, [instructions, filters]);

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
      {/* Responsive Header */}
      <div className="bg-white px-4 md:px-6 py-4 rounded-xl shadow-sm border border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="bg-indigo-600 p-2 rounded-lg text-white">
            <Icons.ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Instruction Tracker</h2>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Process Logic v3.0</p>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <input 
            type="file" 
            id="logic-sync-file" 
            className="hidden" 
            accept=".xlsx, .xls"
            onChange={(e) => e.target.files && handleInstructionUpload(e.target.files[0])}
          />
          <label 
            htmlFor="logic-sync-file"
            className="flex-1 sm:flex-none px-4 md:px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] md:text-xs font-bold rounded-lg cursor-pointer transition-all shadow-sm flex items-center justify-center gap-2 active:scale-95"
          >
            <Icons.Upload className="w-4 h-4" />
            {loading ? "Analyzing..." : "Sync Instructions"}
          </label>
          
          {instructions.length > 0 && (
            <>
              <button 
                onClick={handleDownload}
                className="flex-1 sm:flex-none px-4 md:px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] md:text-xs font-bold rounded-lg transition-all shadow-sm flex items-center justify-center gap-2 active:scale-95"
              >
                <Icons.Download className="w-4 h-4" />
                Download Report
              </button>
              <button 
                onClick={handleClear}
                className="flex-1 sm:flex-none px-4 md:px-5 py-2 text-red-500 hover:text-red-700 hover:bg-red-50 text-[10px] md:text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2"
              >
                <Icons.XMark className="w-4 h-4" />
                Clear
              </button>
            </>
          )}
        </div>
      </div>

      {instructions.length > 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-separate border-spacing-0">
              <thead>
                <tr className="bg-slate-800 text-white text-[9px] md:text-[10px] uppercase font-bold tracking-wider">
                  <th className="px-4 md:px-6 py-3 md:py-4 border-r border-slate-700 w-[100px] whitespace-nowrap">Date</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 border-r border-slate-700 w-[180px] whitespace-nowrap">Sales Order</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 border-r border-slate-700 w-[120px] whitespace-nowrap">Prod Order</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 bg-indigo-700 border-r border-indigo-600 text-center w-[200px] whitespace-nowrap">Status</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 border-r border-slate-700 w-[300px] text-center text-slate-400 font-mono text-[9px] tracking-widest whitespace-nowrap">INV / SD / PL Ref</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 border-r border-slate-700 w-[200px] whitespace-nowrap">Remarks</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 w-[200px] whitespace-nowrap">Portal Response</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInstructions.map((inst, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 md:px-6 py-3 text-[10px] md:text-[11px] text-slate-500 font-medium">{formatShortDate(inst.Date)}</td>
                    <td className="px-4 md:px-6 py-3 text-[10px] md:text-[11px] text-indigo-700 font-bold font-mono truncate max-w-[150px]">{inst.SalesOrder}</td>
                    <td className="px-4 md:px-6 py-3 text-[10px] md:text-[11px] text-slate-400 font-mono">{inst.ProductionOrder || "---"}</td>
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
                        <span className="text-slate-300 italic text-[9px] md:text-[10px] uppercase">No Match</span>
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
            <span className="text-[9px] md:text-[10px] font-bold text-slate-400 uppercase tracking-widest">{filteredInstructions.length} Lines Analyzed</span>
            <span className="text-[9px] md:text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">COMTRACK Process Hub</span>
          </div>
        </div>
      ) : (
        <div className="min-h-[300px] md:h-[400px] bg-white rounded-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center p-6 md:p-10 hover:border-indigo-300 transition-all">
          <div className="bg-slate-50 p-4 md:p-6 rounded-full mb-4 md:mb-6 border border-slate-100">
            <Icons.ClipboardList className="w-10 h-10 md:w-12 md:h-12 text-slate-300" />
          </div>
          <h3 className="text-slate-800 font-bold text-lg md:text-2xl tracking-tight uppercase">Instruction Analysis</h3>
          <p className="text-slate-500 text-xs md:text-sm max-w-sm mt-2 font-medium">
            Sync your SO instructions to visualize current process stages from Transit to Dispatch.
          </p>
        </div>
      )}
    </div>
  );
};

export default Instructions;