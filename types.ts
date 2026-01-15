
export interface DataRow {
  [key: string]: string | number | null;
}

export interface InstructionRow {
  Date: any;
  CustomerCode: string;
  CRE: string;
  SalesOrder: string;
  ProductionOrder: string;
  InstructionTime: any;
  Location: string;
  // Computed fields
  MatchedData?: DataRow | null;
  Status?: string;
  StatusDetails?: string;
}

export type BulkLookupColumn = 
  | 'SalesOrderDeliveryCode' 
  | 'Production Order' 
  | 'Sales Document' 
  | 'Customer Code' 
  | 'Sub Brand' 
  | 'Customer PO Reference' 
  | 'Anything';

export type MatchLogic = 'Standard' | 'LogicA' | 'LogicB';

export type Alignment = 'text-left' | 'text-center' | 'text-right';

export interface ColumnConfig {
  visible: boolean;
  align: Alignment;
  width: string; // 'auto' or specific pixels
}

export interface PageSettings {
  columns: Record<string, ColumnConfig>;
}

export interface FilterCriteria {
  salesOrderDeliveryCode: string;
  salesDocument: string;
  productionOrder: string;
  customerPoReference: string;
  subBrand: string;
  customerCode: string;
  // Date range based on SO Conf. Date (BD)
  soConfDateFrom: string;
  soConfDateTo: string;
  // Tick options
  ignoreBlankCustomerPoRef: boolean;
  ignoreBlankSoConfDate: boolean;
  // True or False filters
  hasSalesDocument: 'all' | 'true' | 'false';
  hasPickingList: 'all' | 'true' | 'false';
  hasFGReadyQtyA: 'all' | 'true' | 'false';
}

export const COLUMN_MAPPING: Record<string, string> = {
  "A": "No",
  "B": "SalesOrderDeliveryCode",
  "C": "Customer PO Reference",
  "D": "SO Del. Qty",
  "E": "Cancelled Qty",
  "F": "Net SO Del. Qty",
  "G": "Unit Price",
  "H": "Net Value",
  "I": "SO Status",
  "J": "SOL Status",
  "K": "Production Order",
  "L": "Sales Document",
  "M": "SalesDocStatus",
  "N": "Picking List",
  "O": "Picking Status",
  "P": "Invoice Num",
  "Q": "Customer Code",
  "R": "Customer",
  "S": "Brand",
  "T": "Sub Brand",
  "U": "Sub Brand Name",
  "V": "Customer Material Code",
  "W": "Item Code",
  "X": "Sub Code 01",
  "Y": "Sub Code 02",
  "Z": "Sub Code 03",
  "AA": "Sub Code 04",
  "AB": "Sub Code 05",
  "AC": "Sub Code 06",
  "AD": "Sub Code 07",
  "AE": "Sub Code 08",
  "AF": "Sub Code 09",
  "AG": "Sub Code 10",
  "AH": "Color",
  "AI": "Color Description",
  "AJ": "FG Transit Qty",
  "AK": "FG Transit Qty (A)",
  "AL": "FG Transit Qty (P)",
  "AM": "FG Ready Qty",
  "AN": "FG Ready Qty (A)",
  "AO": "FG Ready Qty (P)",
  "AP": "FG Ready (P|CLR)",
  "AQ": "FG Ready (P|QA)",
  "AR": "FG Ready (P|INS)",
  "AS": "FG Ready (P|REJ)",
  "AT": "Picking Pending Qty",
  "AU": "Shipping Pending Qty",
  "AV": "Invoice Pending Qty",
  "AW": "Dispatch Pending Qty",
  "AX": "P&R Qty",
  "AY": "P&R Sec. Qty",
  "AZ": "P&R Gross Qty",
  "BA": "P&R Ele. Count",
  "BB": "P&R Con.Ele. Count",
  "BC": "Prod. Conf. Date",
  "BD": "SO Conf. Date",
  "BE": "Shipped Date",
  "BF": "Invoice Date",
  "BG": "Delivery Address",
  "BH": "Order - Status",
  "BI": "Week Status",
  "BJ": "Remarks",
  "BK": "FG Ready Age (D)",
  "BL": "FG Ageing Status",
  "BM": "Portal Response",
  "BN": "Portal Response Date"
};

export const COLUMN_KEYS = Object.values(COLUMN_MAPPING);
