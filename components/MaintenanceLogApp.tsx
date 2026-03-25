'use client';
import { useState, useEffect } from 'react';

interface Property { id: string; address: string; units: number; nickname: string; }
interface MaintenanceItem {
  id: string; propertyId: string; dateReported: string; dateCompleted: string;
  unit: string; category: string; priority: 'emergency'|'high'|'medium'|'low';
  description: string; resolution: string;
  status: 'reported'|'in-progress'|'waiting'|'completed'|'cancelled';
  partsCost: number; laborCost: number;
  contractor: string; tenantName: string; notes: string;
}

const CATEGORIES = ['Plumbing', 'Electrical', 'HVAC', 'Appliance', 'Structural', 'Exterior', 'Pest Control', 'Cleaning', 'Other'];
const PRIORITIES: MaintenanceItem['priority'][] = ['emergency', 'high', 'medium', 'low'];
const STATUSES: MaintenanceItem['status'][] = ['reported', 'in-progress', 'waiting', 'completed', 'cancelled'];
const PROP_KEY = 'ml_properties';
const ITEM_KEY = 'ml_items';

function fmt(n: number) { return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' }); }

function emptyItem(propertyId = ''): MaintenanceItem {
  return { id: crypto.randomUUID(), propertyId, dateReported: new Date().toISOString().split('T')[0], dateCompleted: '', unit: '', category: 'Plumbing', priority: 'medium', description: '', resolution: '', status: 'reported', partsCost: 0, laborCost: 0, contractor: '', tenantName: '', notes: '' };
}

const prioColors: Record<string, string> = { emergency: 'bg-red-100 text-red-700', high: 'bg-orange-100 text-orange-700', medium: 'bg-amber-100 text-amber-700', low: 'bg-green-100 text-green-700' };
const statusColors: Record<string, string> = { reported: 'bg-blue-100 text-blue-700', 'in-progress': 'bg-amber-100 text-amber-700', waiting: 'bg-purple-100 text-purple-700', completed: 'bg-green-100 text-green-700', cancelled: 'bg-slate-100 text-slate-500' };

export default function MaintenanceLogApp() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [items, setItems] = useState<MaintenanceItem[]>([]);
  const [editing, setEditing] = useState<MaintenanceItem | null>(null);
  const [filterProp, setFilterProp] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [showAddProp, setShowAddProp] = useState(false);
  const [newProp, setNewProp] = useState<Property>({ id: '', address: '', units: 1, nickname: '' });
  const [mounted, setMounted] = useState(false);
  const [tab, setTab] = useState<'dashboard'|'items'>('dashboard');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const p = localStorage.getItem(PROP_KEY); setProperties(p ? JSON.parse(p) : []);
      const i = localStorage.getItem(ITEM_KEY); setItems(i ? JSON.parse(i) : []);
      setMounted(true);
    }
  }, []);
  useEffect(() => { if (mounted) localStorage.setItem(PROP_KEY, JSON.stringify(properties)); }, [properties, mounted]);
  useEffect(() => { if (mounted) localStorage.setItem(ITEM_KEY, JSON.stringify(items)); }, [items, mounted]);

  const addProperty = () => {
    if (!newProp.address) return;
    setProperties(prev => [...prev, { ...newProp, id: crypto.randomUUID() }]);
    setNewProp({ id: '', address: '', units: 1, nickname: '' });
    setShowAddProp(false);
  };

  const saveItem = () => {
    if (!editing) return;
    setItems(prev => {
      const idx = prev.findIndex(i => i.id === editing.id);
      if (idx >= 0) { const n = [...prev]; n[idx] = editing; return n; }
      return [editing, ...prev];
    });
    setEditing(null);
  };

  const filtered = items.filter(i => {
    if (filterProp !== 'all' && i.propertyId !== filterProp) return false;
    if (filterStatus !== 'all' && i.status !== filterStatus) return false;
    if (search && !i.description.toLowerCase().includes(search.toLowerCase()) && !i.tenantName.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }).sort((a, b) => new Date(b.dateReported).getTime() - new Date(a.dateReported).getTime());

  const year = new Date().getFullYear();
  const thisYearItems = items.filter(i => i.dateReported.startsWith(String(year)));
  const totalSpent = thisYearItems.reduce((s, i) => s + i.partsCost + i.laborCost, 0);
  const openItems = items.filter(i => !['completed', 'cancelled'].includes(i.status));

  const propName = (id: string) => properties.find(p => p.id === id)?.nickname || properties.find(p => p.id === id)?.address || 'Unknown';

  const printReport = () => {
    const propId = filterProp;
    const reportItems = propId !== 'all' ? items.filter(i => i.propertyId === propId) : items;
    const rows = reportItems.map(i => `<tr><td style="padding:4px 8px;border-bottom:1px solid #e5e7eb;font-size:12px">${i.dateReported}</td><td style="padding:4px 8px;border-bottom:1px solid #e5e7eb;font-size:12px">${propName(i.propertyId)}</td><td style="padding:4px 8px;border-bottom:1px solid #e5e7eb;font-size:12px">${i.category}</td><td style="padding:4px 8px;border-bottom:1px solid #e5e7eb;font-size:12px">${i.description}</td><td style="padding:4px 8px;border-bottom:1px solid #e5e7eb;font-size:12px">${i.status}</td><td style="padding:4px 8px;border-bottom:1px solid #e5e7eb;font-size:12px;text-align:right">${fmt(i.partsCost + i.laborCost)}</td></tr>`).join('');
    const total = reportItems.reduce((s, i) => s + i.partsCost + i.laborCost, 0);
    const html = `<!DOCTYPE html><html><head><title>Maintenance Report</title><style>body{font-family:-apple-system,sans-serif;max-width:900px;margin:30px auto;font-size:14px}@media print{body{margin:15px}}</style></head><body>
<h1 style="font-size:18px">Maintenance Report${propId !== 'all' ? ' — ' + propName(propId) : ''}</h1>
<p style="color:#6b7280;font-size:12px">Generated ${new Date().toLocaleDateString()} &middot; ${reportItems.length} items &middot; Total: ${fmt(total)}</p>
<table style="width:100%;border-collapse:collapse;margin-top:16px"><tr style="background:#f1f5f9"><th style="text-align:left;padding:6px 8px;font-size:12px">Date</th><th style="text-align:left;padding:6px 8px;font-size:12px">Property</th><th style="text-align:left;padding:6px 8px;font-size:12px">Category</th><th style="text-align:left;padding:6px 8px;font-size:12px">Description</th><th style="text-align:left;padding:6px 8px;font-size:12px">Status</th><th style="text-align:right;padding:6px 8px;font-size:12px">Cost</th></tr>${rows}
<tr style="font-weight:700"><td colspan="5" style="padding:6px 8px">Total</td><td style="text-align:right;padding:6px 8px">${fmt(total)}</td></tr></table>
<p style="font-size:10px;color:#9ca3af;margin-top:24px">Generated by MaintenanceLog</p></body></html>`;
    const w = window.open('', '_blank');
    if (w) { w.document.write(html); w.document.close(); w.setTimeout(() => w.print(), 300); }
  };

  const exportData = () => {
    const data = JSON.stringify({ properties, items }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `maintenancelog-${new Date().toISOString().split('T')[0]}.json`; a.click();
    URL.revokeObjectURL(url);
  };

  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        if (data.properties) setProperties(data.properties);
        if (data.items) setItems(data.items);
      } catch { alert('Invalid file'); }
    };
    reader.readAsText(file);
  };

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-5xl mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">MaintenanceLog</h1>
            <p className="text-slate-500 text-sm">Property maintenance tracker</p>
          </div>
          <div className="flex gap-2">
            <button onClick={exportData} className="text-sm border border-slate-300 px-3 py-1.5 rounded-lg text-slate-600 hover:text-slate-800">Export</button>
            <label className="text-sm border border-slate-300 px-3 py-1.5 rounded-lg text-slate-600 hover:text-slate-800 cursor-pointer">Import<input type="file" accept=".json" className="hidden" onChange={importData} /></label>
            <button onClick={() => setEditing(emptyItem(filterProp !== 'all' ? filterProp : properties[0]?.id || ''))} className="bg-emerald-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-emerald-700">+ New Item</button>
          </div>
        </div>

        {/* Properties bar */}
        <div className="flex items-center gap-2 mb-6 flex-wrap">
          <span className="text-xs text-slate-500 uppercase font-medium">Properties:</span>
          {properties.map(p => (
            <span key={p.id} className="bg-white border border-slate-200 px-3 py-1 rounded-full text-sm">{p.nickname || p.address}
              <button onClick={() => { setProperties(prev => prev.filter(x => x.id !== p.id)); }} className="ml-2 text-slate-400 hover:text-red-500">&times;</button>
            </span>
          ))}
          {showAddProp ? (
            <div className="flex gap-2 items-center">
              <input className="border border-slate-300 rounded px-2 py-1 text-sm" placeholder="Address" value={newProp.address} onChange={e => setNewProp({...newProp, address: e.target.value})} />
              <input className="border border-slate-300 rounded px-2 py-1 text-sm w-24" placeholder="Nickname" value={newProp.nickname} onChange={e => setNewProp({...newProp, nickname: e.target.value})} />
              <button onClick={addProperty} className="text-emerald-600 text-sm font-medium">Add</button>
              <button onClick={() => setShowAddProp(false)} className="text-slate-400 text-sm">Cancel</button>
            </div>
          ) : (
            <button onClick={() => setShowAddProp(true)} className="text-emerald-600 text-sm font-medium">+ Add</button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-slate-200 rounded-lg p-1 w-fit">
          <button onClick={() => setTab('dashboard')} className={`px-4 py-1.5 rounded-md text-sm font-medium ${tab === 'dashboard' ? 'bg-white shadow-sm text-emerald-700' : 'text-slate-600'}`}>Dashboard</button>
          <button onClick={() => setTab('items')} className={`px-4 py-1.5 rounded-md text-sm font-medium ${tab === 'items' ? 'bg-white shadow-sm text-emerald-700' : 'text-slate-600'}`}>All Items</button>
        </div>

        {tab === 'dashboard' && (
          <div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-white rounded-xl border border-slate-200 p-4"><p className="text-xs text-slate-500 uppercase">Total Items</p><p className="text-2xl font-bold">{items.length}</p></div>
              <div className="bg-white rounded-xl border border-slate-200 p-4"><p className="text-xs text-slate-500 uppercase">Open</p><p className="text-2xl font-bold text-amber-600">{openItems.length}</p></div>
              <div className="bg-white rounded-xl border border-slate-200 p-4"><p className="text-xs text-slate-500 uppercase">Spent ({year})</p><p className="text-2xl font-bold text-emerald-700">{fmt(totalSpent)}</p></div>
              <div className="bg-white rounded-xl border border-slate-200 p-4"><p className="text-xs text-slate-500 uppercase">Properties</p><p className="text-2xl font-bold">{properties.length}</p></div>
            </div>

            {/* Category breakdown */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6">
              <h3 className="font-semibold text-sm mb-3">Cost by Category ({year})</h3>
              <div className="space-y-2">
                {CATEGORIES.map(cat => {
                  const catTotal = thisYearItems.filter(i => i.category === cat).reduce((s, i) => s + i.partsCost + i.laborCost, 0);
                  if (catTotal === 0) return null;
                  const pct = totalSpent > 0 ? (catTotal / totalSpent) * 100 : 0;
                  return (
                    <div key={cat} className="flex items-center gap-3">
                      <span className="text-sm w-28 text-slate-600">{cat}</span>
                      <div className="flex-1 bg-slate-100 rounded-full h-4 overflow-hidden"><div className="bg-emerald-500 h-full rounded-full" style={{ width: `${pct}%` }} /></div>
                      <span className="text-sm font-mono w-24 text-right">{fmt(catTotal)}</span>
                    </div>
                  );
                }).filter(Boolean)}
                {totalSpent === 0 && <p className="text-slate-400 text-sm">No expenses recorded this year.</p>}
              </div>
            </div>

            {/* Recent open items */}
            {openItems.length > 0 && (
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <h3 className="font-semibold text-sm mb-3">Open Items</h3>
                <div className="space-y-2">
                  {openItems.slice(0, 10).map(i => (
                    <div key={i.id} className="flex items-center justify-between border border-slate-100 rounded-lg p-3 cursor-pointer hover:bg-slate-50" onClick={() => setEditing(i)}>
                      <div>
                        <p className="text-sm font-medium">{i.description.slice(0, 60) || 'No description'}</p>
                        <p className="text-xs text-slate-500">{propName(i.propertyId)} &middot; {i.dateReported}</p>
                      </div>
                      <div className="flex gap-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${prioColors[i.priority]}`}>{i.priority}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[i.status]}`}>{i.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'items' && (
          <div>
            <div className="flex gap-2 mb-4 flex-wrap">
              <input className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm flex-1 min-w-[200px]" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
              <select className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm" value={filterProp} onChange={e => setFilterProp(e.target.value)}>
                <option value="all">All Properties</option>
                {properties.map(p => <option key={p.id} value={p.id}>{p.nickname || p.address}</option>)}
              </select>
              <select className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                <option value="all">All Statuses</option>
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <button onClick={printReport} className="text-sm border border-slate-300 px-3 py-1.5 rounded-lg text-slate-600 hover:text-slate-800">Print Report</button>
            </div>

            {filtered.length === 0 ? (
              <div className="text-center py-16 text-slate-400"><p>No maintenance items found.</p></div>
            ) : (
              <div className="space-y-2">
                {filtered.map(i => (
                  <div key={i.id} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between cursor-pointer hover:border-emerald-300" onClick={() => setEditing(i)}>
                    <div className="flex-1">
                      <p className="font-medium text-sm">{i.description.slice(0, 80) || 'No description'}</p>
                      <p className="text-xs text-slate-500">{propName(i.propertyId)}{i.unit ? ` #${i.unit}` : ''} &middot; {i.category} &middot; {i.dateReported}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${prioColors[i.priority]}`}>{i.priority}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[i.status]}`}>{i.status}</span>
                      {(i.partsCost + i.laborCost) > 0 && <span className="text-sm font-mono text-slate-600">{fmt(i.partsCost + i.laborCost)}</span>}
                      <button onClick={(e) => { e.stopPropagation(); setItems(prev => prev.filter(x => x.id !== i.id)); }} className="text-slate-400 hover:text-red-500">&times;</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Edit modal */}
        {editing && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setEditing(null)}>
            <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <h2 className="font-semibold text-lg mb-4">{items.find(i => i.id === editing.id) ? 'Edit' : 'New'} Maintenance Item</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Property</label><select className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={editing.propertyId} onChange={e => setEditing({...editing, propertyId: e.target.value})}><option value="">Select...</option>{properties.map(p => <option key={p.id} value={p.id}>{p.nickname || p.address}</option>)}</select></div>
                <div><label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Unit</label><input className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={editing.unit} onChange={e => setEditing({...editing, unit: e.target.value})} /></div>
                <div><label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Category</label><select className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={editing.category} onChange={e => setEditing({...editing, category: e.target.value})}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></div>
                <div><label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Priority</label><select className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={editing.priority} onChange={e => setEditing({...editing, priority: e.target.value as MaintenanceItem['priority']})}>{PRIORITIES.map(p => <option key={p}>{p}</option>)}</select></div>
                <div><label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Status</label><select className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={editing.status} onChange={e => setEditing({...editing, status: e.target.value as MaintenanceItem['status']})}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></div>
                <div><label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Date Reported</label><input type="date" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={editing.dateReported} onChange={e => setEditing({...editing, dateReported: e.target.value})} /></div>
                <div><label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Date Completed</label><input type="date" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={editing.dateCompleted} onChange={e => setEditing({...editing, dateCompleted: e.target.value})} /></div>
                <div><label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Tenant</label><input className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={editing.tenantName} onChange={e => setEditing({...editing, tenantName: e.target.value})} /></div>
                <div className="col-span-2"><label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Description</label><textarea className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm h-20" value={editing.description} onChange={e => setEditing({...editing, description: e.target.value})} /></div>
                <div className="col-span-2"><label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Resolution / Work Performed</label><textarea className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm h-20" value={editing.resolution} onChange={e => setEditing({...editing, resolution: e.target.value})} /></div>
                <div><label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Parts Cost</label><input type="number" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={editing.partsCost || ''} onChange={e => setEditing({...editing, partsCost: Number(e.target.value)})} /></div>
                <div><label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Labor Cost</label><input type="number" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={editing.laborCost || ''} onChange={e => setEditing({...editing, laborCost: Number(e.target.value)})} /></div>
                <div><label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Contractor / Vendor</label><input className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={editing.contractor} onChange={e => setEditing({...editing, contractor: e.target.value})} /></div>
                <div><label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Notes</label><input className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={editing.notes} onChange={e => setEditing({...editing, notes: e.target.value})} /></div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button onClick={() => setEditing(null)} className="text-slate-500 hover:text-slate-800 text-sm">Cancel</button>
                <button onClick={saveItem} className="bg-emerald-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-emerald-700">Save</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
