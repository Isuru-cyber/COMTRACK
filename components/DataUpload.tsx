
import React, { useState } from 'react';
import { Icons } from '../constants';

interface DataUploadProps {
  onUpload: (file: File) => void;
  loading: boolean;
}

const DataUpload: React.FC<DataUploadProps> = ({ onUpload, loading }) => {
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onUpload(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      onUpload(e.target.files[0]);
    }
  };

  return (
    <div className="max-w-xl w-full">
      <div 
        className={`relative bg-white border-2 border-dashed rounded-2xl p-12 text-center transition-all ${
          dragActive ? "border-blue-500 bg-blue-50" : "border-slate-200 hover:border-blue-400"
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input 
          type="file" 
          id="file-upload" 
          className="hidden" 
          accept=".xlsx, .xls, .csv" 
          onChange={handleChange}
          disabled={loading}
        />
        <label htmlFor="file-upload" className="cursor-pointer">
          <div className="bg-blue-100 text-blue-600 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
            {loading ? (
              <svg className="animate-spin h-8 w-8" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <Icons.Upload className="w-8 h-8" />
            )}
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">
            {loading ? "Processing Data..." : "Upload Data Sheet"}
          </h3>
          <p className="text-slate-500 mb-8 max-w-sm mx-auto">
            {loading 
              ? "We're parsing your file and preparing the preview. This may take a moment for larger datasets."
              : "Drag and drop your Excel (.xlsx) or CSV file here to begin the analysis."
            }
          </p>
          {!loading && (
            <div className="inline-flex px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors shadow-lg shadow-blue-200">
              Select File
            </div>
          )}
        </label>
        
        <div className="mt-8 pt-8 border-t border-slate-100 grid grid-cols-2 gap-4">
          <div className="flex items-start gap-3 text-left">
            <div className="bg-slate-100 p-2 rounded-lg mt-1">
              <Icons.FileText className="w-4 h-4 text-slate-500" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700">66 Columns Supported</p>
              <p className="text-[10px] text-slate-400 leading-tight">Full range from Sales Orders to Portal Responses</p>
            </div>
          </div>
          <div className="flex items-start gap-3 text-left">
            <div className="bg-slate-100 p-2 rounded-lg mt-1">
              <Icons.Search className="w-4 h-4 text-slate-500" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700">Smart Search</p>
              <p className="text-[10px] text-slate-400 leading-tight">Filter by SO, PO, Document, or Brands instantly</p>
            </div>
          </div>
        </div>
      </div>
      <p className="text-center mt-6 text-sm text-slate-400">
        Supported formats: .xlsx, .xls, .csv (Max 10MB recommended)
      </p>
    </div>
  );
};

export default DataUpload;
