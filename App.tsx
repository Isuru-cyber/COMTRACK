import React, { useState, useCallback, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { DataRow, FilterCriteria, COLUMN_KEYS, BulkLookupColumn, MatchLogic, PageSettings, ColumnConfig, Alignment, InstructionRow } from './types';
import { Icons } from './constants';
import FilterPanel from './components/FilterPanel';
import DataTable from './components/DataTable';
import DataUpload from './components/DataUpload';
import BulkSearch from './components/BulkSearch';
import Instructions from './components/Instructions';
import InstructionsV2 from './components/InstructionsV2';
import Settings from './components/Settings';

type AppTab = 'preview' | 'advanced' | 'bulk' | 'instructions' | 'instructionsV2' | 'settings';

const App: React.FC = () => {
  const [data, setData] = useState<DataRow[]>([]);
  const [mainFilteredData, setMainFilteredData] = useState<DataRow[]>([]);
  const [standaloneFilteredData, setStandaloneFilteredData] = useState<DataRow[]>([]);
  const [instructionsData, setInstructionsData] = useState<InstructionRow[]>([]);
  const [instructionsV2Data, setInstructionsV2Data] = useState<InstructionRow[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>('preview');

  const initialColumnConfig = (page: 'bulk' | 'preview'): Record<string, ColumnConfig> => {
    const configs: Record<string, ColumnConfig> = {};
    const getBulkAlignment = (key: string): Alignment => {
      const left = ["Delivery Address", "Remarks", "Portal Response"];
      const right = ["SO Del. Qty", "FG Transit Qty", "FG Ready Qty (A)", "FG Ready Qty (P)"];
      if (left.includes(key)) return 'text-left';
      if (right.includes(key)) return 'text-right';
      return 'text-center';
    };

    const bulkVisible = [
      "No", "SalesOrderDeliveryCode", "Customer PO Reference", "SO Del. Qty",
      "SOL Status", "Production Order", "Sales Document", "SalesDocStatus",
      "Picking List", "Picking Status", "Invoice Num", "Customer Code",
      "Customer", "FG Transit Qty", "FG Ready Qty (A)", "FG Ready Qty (P)",
      "P&R Ele. Count", "SO Conf. Date", "Shipped Date", "Invoice Date",
      "Delivery Address", "Remarks", "Portal Response"
    ];

    COLUMN_KEYS.forEach(key => {
      if (page === 'bulk') {
        configs[key] = {
          visible: bulkVisible.includes(key),
          align: getBulkAlignment(key),
          width: ['No', 'SalesOrderDeliveryCode', 'Sales Document'].includes(key) ? 'auto' : '160px'
        };
      } else {
        configs[key] = {
          visible: true,
          align: 'text-center',
          width: 'auto'
        };
      }
    });
    return configs;
  };

  const [pageSettings, setPageSettings] = useState<Record<string, PageSettings>>({
    preview: { columns: initialColumnConfig('preview') },
    bulk: { columns: initialColumnConfig('bulk') }
  });
  
  const [advFilters, setAdvFilters] = useState<FilterCriteria>({
    salesOrderDeliveryCode: '',
    salesDocument: '',
    productionOrder: '',
    customerPoReference: '',
    subBrand: '',
    customerCode: '',
    soConfDateFrom: '2024-01-01',
    soConfDateTo: '',
    ignoreBlankCustomerPoRef: false,
    ignoreBlankSoConfDate: false,
    hasSalesDocument: 'all',
    hasPickingList: 'all',
    hasFGReadyQtyA: 'all',
  });
  const [advBulkInput, setAdvBulkInput] = useState('');
  const [advBulkColumn, setAdvBulkColumn] = useState<BulkLookupColumn>('SalesOrderDeliveryCode');
  const [advBulkLogic, setAdvBulkLogic] = useState<MatchLogic>('Standard');

  const [stBulkInput, setStBulkInput] = useState('');
  const [stBulkColumn, setStBulkColumn] = useState<BulkLookupColumn>('SalesOrderDeliveryCode');
  const [stBulkLogic, setStBulkLogic] = useState<MatchLogic>('Standard');

  const handleFileUpload = useCallback(async (file: File) => {
    setLoading(true);
    try {
      const reader = new FileReader();
      reader.onload = (e) => {
        const binaryStr = e.target?.result;
        const workbook = XLSX.read(binaryStr, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json<any>(sheet, { header: 1 });
        
        const rows: DataRow[] = jsonData.slice(1).map((rowArr: any[]) => {
          const obj: DataRow = {};
          COLUMN_KEYS.forEach((key, index) => {
            let val = rowArr[index];
            if (val !== undefined && val !== null) {
              if (typeof val === 'string') {
                val = val.trim();
                const numVal = Number(val.replace(/,/g, ''));
                if (val !== '' && !isNaN(numVal)) val = numVal;
              }
            } else {
              val = null;
            }
            obj[key] = val;
          });
          return obj;
        });

        setData(rows);
        setMainFilteredData(rows);
        setStandaloneFilteredData(rows);
        setIsLoaded(true);
        setLoading(false);
      };
      reader.readAsBinaryString(file);
    } catch (error) {
      console.error("Error reading file:", error);
      setLoading(false);
    }
  }, []);

  const activeData = useMemo(() => {
    return activeTab === 'bulk' ? standaloneFilteredData : mainFilteredData;
  }, [activeTab, standaloneFilteredData, mainFilteredData]);

  const activeTotals = useMemo(() => {
    let transit = 0;
    let approved = 0;
    let pending = 0;
    activeData.forEach(row => {
      transit += Number(row["FG Transit Qty"] || 0);
      approved += Number(row["FG Ready Qty (A)"] || 0);
      pending += Number(row["FG Ready Qty (P)"] || 0);
    });
    return { transit, approved, pending };
  }, [activeData]);

  const extractSOCode = (val: string) => {
    const match = val.match(/[A-Z]+\d+/i);
    return match ? match[0].toLowerCase() : val.toLowerCase();
  };

  const performFilter = useCallback((sourceData: DataRow[], criteria: FilterCriteria | null, bulkIn: string, bulkCol: BulkLookupColumn, bulkLog: MatchLogic) => {
    const cleanedBulkInputs = bulkIn.split(/[\n,;]/).map(item => item.trim().toLowerCase()).filter(item => item.length > 0);
    return sourceData.filter((row) => {
      if (criteria) {
        const matchText = (field: string, filterVal: string) => !filterVal || String(row[field] || "").toLowerCase().includes(filterVal.toLowerCase());
        if (!matchText("SalesOrderDeliveryCode", criteria.salesOrderDeliveryCode)) return false;
        if (!matchText("Sales Document", criteria.salesDocument)) return false;
        if (!matchText("Production Order", criteria.productionOrder)) return false;
        if (!matchText("Customer PO Reference", criteria.customerPoReference)) return false;
        if (!matchText("Sub Brand", criteria.subBrand)) return false;
        if (!matchText("Customer Code", criteria.customerCode)) return false;
        if (criteria.ignoreBlankCustomerPoRef && !row["Customer PO Reference"]) return false;
        if (criteria.ignoreBlankSoConfDate && !row["SO Conf. Date"]) return false;
        if (criteria.soConfDateFrom || criteria.soConfDateTo) {
          const rawDate = row["SO Conf. Date"];
          if (!rawDate) return false;
          let rowDate: number;
          if (typeof rawDate === 'number') { rowDate = new Date((rawDate - 25569) * 86400 * 1000).getTime(); } 
          else { rowDate = new Date(String(rawDate)).getTime(); }
          if (criteria.soConfDateFrom && rowDate < new Date(criteria.soConfDateFrom).getTime()) return false;
          if (criteria.soConfDateTo && rowDate > new Date(criteria.soConfDateTo).getTime()) return false;
        }
        const checkTF = (val: any, target: 'all' | 'true' | 'false', logic?: (v: any) => boolean) => {
          if (target === 'all') return true;
          const isTrue = logic ? logic(val) : (val !== null && val !== undefined && String(val).trim() !== "");
          return target === 'true' ? isTrue : !isTrue;
        };
        if (!checkTF(row["Sales Document"], criteria.hasSalesDocument)) return false;
        if (!checkTF(row["Picking List"], criteria.hasPickingList)) return false;
        if (!checkTF(row["FG Ready Qty (A)"], criteria.hasFGReadyQtyA, (v) => typeof v === 'number' && v > 0)) return false;
      }
      if (cleanedBulkInputs.length > 0) {
        const columnsToSearch = bulkCol === 'Anything' ? ['SalesOrderDeliveryCode', 'Production Order', 'Sales Document', 'Customer Code', 'Sub Brand', 'Customer PO Reference'] : [bulkCol];
        return columnsToSearch.some(colName => {
          const dataValue = String(row[colName] || "").toLowerCase().trim();
          return cleanedBulkInputs.some(input => {
            if (bulkLog === 'Standard') return dataValue === input;
            if (bulkLog === 'LogicA') return dataValue.includes(input);
            if (bulkLog === 'LogicB' && colName === 'SalesOrderDeliveryCode') {
              return extractSOCode(dataValue) === extractSOCode(input) || dataValue.includes(extractSOCode(input));
            }
            return dataValue === input;
          });
        });
      }
      return true;
    });
  }, []);

  const applyAdvancedCombined = useCallback(() => {
    const result = performFilter(data, advFilters, advBulkInput, advBulkColumn, advBulkLogic);
    setMainFilteredData(result);
    setActiveTab('preview');
  }, [data, advFilters, advBulkInput, advBulkColumn, advBulkLogic, performFilter]);

  const applyStandaloneBulk = useCallback(() => {
    const result = performFilter(data, null, stBulkInput, stBulkColumn, stBulkLogic);
    setStandaloneFilteredData(result);
  }, [data, stBulkInput, stBulkColumn, stBulkLogic, performFilter]);

  const handleClearAdvanced = useCallback(() => {
    setAdvFilters({ salesOrderDeliveryCode: '', salesDocument: '', productionOrder: '', customerPoReference: '', subBrand: '', customerCode: '', soConfDateFrom: '2024-01-01', soConfDateTo: '', ignoreBlankCustomerPoRef: false, ignoreBlankSoConfDate: false, hasSalesDocument: 'all', hasPickingList: 'all', hasFGReadyQtyA: 'all' });
    setAdvBulkInput('');
    setMainFilteredData(data);
  }, [data]);

  const handleExport = useCallback((rows: DataRow[]) => {
    if (rows.length === 0) return;
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "COMTRACK_Export");
    XLSX.writeFile(wb, `COMTRACK_Export_${new Date().toISOString().split('T')[0]}.xlsx`);
  }, []);

  const updateSettings = (page: string, key: string, config: Partial<ColumnConfig>) => {
    setPageSettings(prev => ({ ...prev, [page]: { ...prev[page], columns: { ...prev[page].columns, [key]: { ...prev[page].columns[key], ...config } } } }));
  };

  const formatHeaderNum = (num: number) => {
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(num);
  };

  const VerticalSeparator = () => <div className="hidden lg:block h-10 w-px bg-slate-200 mx-2"></div>;

  const handleResetApp = () => {
    setData([]);
    setMainFilteredData([]);
    setStandaloneFilteredData([]);
    setInstructionsData([]);
    setInstructionsV2Data([]);
    setIsLoaded(false);
    setActiveTab('preview');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-[100] px-4 md:px-6 py-3 md:py-4 md:h-[70px] flex flex-col md:flex-row justify-between items-center gap-4 shadow-sm">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="bg-blue-600 p-2 rounded-lg text-white">
            <Icons.Table className="w-5 h-5 md:w-6 md:h-6" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-slate-900 tracking-tight uppercase leading-none">COMTRACK</h1>
            <p className="text-[9px] md:text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5 md:mt-1">Supply Chain Hub</p>
          </div>
        </div>

        {isLoaded && (
          <div className="flex flex-col sm:flex-row items-center gap-4 md:gap-8 w-full md:w-auto">
            <div className="flex items-center justify-between sm:justify-center w-full sm:w-auto overflow-x-auto no-scrollbar py-1">
              <div className="text-center px-2 md:px-4 min-w-[60px]">
                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Pool</p>
                <p className="text-sm md:text-lg font-bold text-slate-700 leading-none">{data.length.toLocaleString()}</p>
              </div>
              
              <VerticalSeparator />

              <div className="text-center px-2 md:px-4 min-w-[80px]">
                <p className="text-[9px] text-orange-400 font-bold uppercase tracking-wider mb-0.5 whitespace-nowrap">Transit</p>
                <p className="text-sm md:text-lg font-bold text-orange-600 leading-none">{formatHeaderNum(activeTotals.transit)}</p>
              </div>

              <VerticalSeparator />

              <div className="text-center px-2 md:px-4 min-w-[80px]">
                <p className="text-[9px] text-green-400 font-bold uppercase tracking-wider mb-0.5 whitespace-nowrap">Ready A</p>
                <p className="text-sm md:text-lg font-bold text-green-600 leading-none">{formatHeaderNum(activeTotals.approved)}</p>
              </div>

              <VerticalSeparator />

              <div className="text-center px-2 md:px-4 min-w-[80px]">
                <p className="text-[9px] text-red-400 font-bold uppercase tracking-wider mb-0.5 whitespace-nowrap">Ready P</p>
                <p className="text-sm md:text-lg font-bold text-red-600 leading-none">{formatHeaderNum(activeTotals.pending)}</p>
              </div>

              <VerticalSeparator />

              <div className="text-center px-2 md:px-4 min-w-[60px]">
                <p className="text-[9px] text-blue-400 font-bold uppercase tracking-wider mb-0.5 whitespace-nowrap">Active</p>
                <p className="text-sm md:text-lg font-bold text-blue-600 leading-none">{activeData.length.toLocaleString()}</p>
              </div>
            </div>
            
            <div className="flex gap-2 w-full sm:w-auto">
              <button onClick={() => handleExport(activeData)} className="flex-1 sm:flex-none px-3 md:px-4 py-2 text-[10px] md:text-xs font-bold text-white bg-green-600 hover:bg-green-700 rounded-md transition-all flex items-center justify-center gap-2 shadow-sm uppercase tracking-wide">
                <Icons.Download className="w-4 h-4" />
                <span className="hidden sm:inline">Download</span>
              </button>

              <button onClick={handleResetApp} className="flex-1 sm:flex-none px-3 md:px-4 py-2 text-[10px] md:text-xs font-bold text-red-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-all flex items-center justify-center gap-2 uppercase tracking-wide">
                <Icons.Upload className="w-4 h-4" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {isLoaded && (
        <nav className="bg-white border-b border-slate-200 px-4 md:px-6 overflow-x-auto custom-scrollbar sticky top-[125px] md:top-[70px] h-[52px] z-[90]">
          <div className="flex gap-6 md:gap-8 whitespace-nowrap h-full">
            {[
              { id: 'preview', label: 'Dashboard', icon: Icons.Table },
              { id: 'instructions', label: 'Instructions', icon: Icons.ClipboardList },
              { id: 'instructionsV2', label: 'Instructions-V2', icon: Icons.ClipboardList },
              { id: 'advanced', label: 'Advanced Filter', icon: Icons.Filter },
              { id: 'bulk', label: 'Bulk Filter', icon: Icons.Search },
              { id: 'settings', label: 'Settings', icon: Icons.Search }
            ].map((tab) => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id as AppTab)} className={`h-full text-[10px] md:text-[11px] font-bold uppercase tracking-widest border-b-2 transition-all flex items-center gap-2 ${activeTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-800'}`}>
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </nav>
      )}

      <main className="flex-1 p-3 md:p-6 max-w-[1700px] mx-auto w-full overflow-x-hidden">
        {!isLoaded ? (
          <div className="min-h-[calc(100vh-200px)] flex items-center justify-center p-4">
            <DataUpload onUpload={handleFileUpload} loading={loading} />
          </div>
        ) : (
          <div className="space-y-4 md:space-y-6">
            {activeTab === 'instructions' && (
              <Instructions 
                dataSheet={data} 
                instructions={instructionsData} 
                setInstructions={setInstructionsData} 
              />
            )}
            {activeTab === 'instructionsV2' && (
              <InstructionsV2
                dataSheet={data}
                instructions={instructionsV2Data}
                setInstructions={setInstructionsV2Data}
              />
            )}
            {activeTab === 'settings' && <Settings settings={pageSettings} onUpdate={updateSettings} />}
            {activeTab === 'advanced' && (
              <div className="space-y-4 md:space-y-6">
                <FilterPanel filters={advFilters} setFilters={setAdvFilters} onApply={applyAdvancedCombined} onClear={handleClearAdvanced} isAdvanced={true} />
                <BulkSearch onSearch={applyAdvancedCombined} inputText={advBulkInput} setInputText={setAdvBulkInput} column={advBulkColumn} setColumn={setAdvBulkColumn} logic={advBulkLogic} setLogic={setAdvBulkLogic} />
              </div>
            )}
            {activeTab === 'bulk' && (
              <div className="space-y-4 md:space-y-6">
                <BulkSearch onSearch={applyStandaloneBulk} inputText={stBulkInput} setInputText={setStBulkInput} column={stBulkColumn} setColumn={setStBulkColumn} logic={stBulkLogic} setLogic={setStBulkLogic} />
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                  <div className="px-4 md:px-6 py-3 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
                    <h2 className="text-[10px] md:text-xs font-bold text-slate-800 uppercase tracking-widest">Bulk Result View</h2>
                    <span className="text-[9px] md:text-[10px] font-bold text-blue-600 uppercase tracking-widest">{standaloneFilteredData.length} Matches</span>
                  </div>
                  <DataTable rows={standaloneFilteredData.slice(0, 500)} columnSettings={pageSettings.bulk.columns} />
                </div>
              </div>
            )}
            {activeTab === 'preview' && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-4 md:px-6 py-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
                  <h2 className="text-xs md:text-sm font-bold text-slate-800 uppercase tracking-widest">Master Data Preview</h2>
                  <span className="text-[9px] md:text-[10px] font-bold text-slate-400 uppercase tracking-widest">Top 250 records</span>
                </div>
                <DataTable rows={mainFilteredData.slice(0, 250)} columnSettings={pageSettings.preview.columns} />
              </div>
            )}
          </div>
        )}
      </main>
      
      <footer className="bg-white border-t border-slate-200 py-4 px-6 text-center">
        <p className="text-[9px] md:text-[10px] text-slate-400 font-bold uppercase tracking-widest">COMTRACK Supply Chain Intelligence © 2024</p>
      </footer>
    </div>
  );
};

export default App;