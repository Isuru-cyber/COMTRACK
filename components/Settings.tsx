
import React from 'react';
import { COLUMN_KEYS, Alignment, PageSettings, ColumnConfig } from '../types';
import { Icons } from '../constants';

interface SettingsProps {
  settings: Record<string, PageSettings>;
  onUpdate: (page: string, key: string, config: Partial<ColumnConfig>) => void;
}

const Settings: React.FC<SettingsProps> = ({ settings, onUpdate }) => {
  const pages = [
    { id: 'preview', label: 'Data Preview Page' },
    { id: 'bulk', label: 'Bulk Filter Page' }
  ];

  return (
    <div className="space-y-8 pb-20">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
          <Icons.ClipboardList className="w-5 h-5 text-blue-600" />
          <h3 className="font-bold text-slate-800">Application Configuration</h3>
        </div>
        <p className="text-sm text-slate-500 mb-8">
          Configure which data columns are visible and their text alignment for each functional page of the app.
        </p>

        <div className="space-y-12">
          {pages.map(page => (
            <div key={page.id} className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-6 w-1 bg-blue-600 rounded-full"></div>
                <h4 className="font-bold text-slate-700">{page.label} Settings</h4>
              </div>

              <div className="bg-slate-50 rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                      <th className="px-6 py-3">Visibility</th>
                      <th className="px-6 py-3">Column Name</th>
                      <th className="px-6 py-3">Alignment</th>
                      <th className="px-6 py-3">Width Mode</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {COLUMN_KEYS.map(key => {
                      const config = settings[page.id].columns[key];
                      return (
                        <tr key={key} className="hover:bg-blue-50/30 transition-colors">
                          <td className="px-6 py-3 w-[120px]">
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input 
                                type="checkbox" 
                                checked={config.visible} 
                                onChange={(e) => onUpdate(page.id, key, { visible: e.target.checked })}
                                className="sr-only peer" 
                              />
                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                            </label>
                          </td>
                          <td className="px-6 py-3">
                            <span className={`text-xs font-medium ${config.visible ? 'text-slate-800' : 'text-slate-400'}`}>
                              {key}
                            </span>
                          </td>
                          <td className="px-6 py-3 w-[200px]">
                            <select 
                              value={config.align}
                              disabled={!config.visible}
                              onChange={(e) => onUpdate(page.id, key, { align: e.target.value as Alignment })}
                              className="text-xs bg-slate-50 border border-slate-200 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                            >
                              <option value="text-left">Align Left</option>
                              <option value="text-center">Center</option>
                              <option value="text-right">Align Right</option>
                            </select>
                          </td>
                          <td className="px-6 py-3 w-[200px]">
                            <select 
                              value={config.width === 'auto' ? 'auto' : 'fixed'}
                              disabled={!config.visible}
                              onChange={(e) => onUpdate(page.id, key, { width: e.target.value === 'auto' ? 'auto' : '160px' })}
                              className="text-xs bg-slate-50 border border-slate-200 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                            >
                              <option value="auto">Auto (Flexible)</option>
                              <option value="fixed">Fixed Width</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Settings;
