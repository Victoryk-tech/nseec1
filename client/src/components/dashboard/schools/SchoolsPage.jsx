import { useCallback, useEffect, useRef, useState } from "react";
import { School, Plus, Upload, Search, Pencil, Trash2, X, Check, Loader2, Download } from "lucide-react";
import toast from "react-hot-toast";
import DashboardHeader from "@/components/dashboard/layout/DashboardHeader";
import DataTable from "@/components/dashboard/ui/DataTable";
import { useUIStore } from "@/store/uiStore";
import { useAuthStore } from "@/store/authStore";
import * as api from "@/components/dashboard/posts/postApi";

export const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta",
  "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi",
  "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto",
  "Taraba", "Yobe", "Zamfara",
];
const OWNERSHIP = ["Federal", "State", "Private", "Community", "Mission"];
const CSV_COLUMNS = ["name", "state", "lga", "type", "ownership", "status", "address", "phone", "email"];
const EMPTY = { name: "", state: "", lga: "", type: "Senior Secondary", ownership: "State", status: "active", address: "", phone: "", email: "" };
const inputCls = "w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24c2c2] bg-white";

/** Minimal RFC-4180 CSV parser (quoted fields, escaped quotes, CRLF). */
function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim()));
}

function SchoolForm({ initial, onSave, onCancel, saving }) {
  const [v, setV] = useState({ ...EMPTY, ...initial });
  const field = (key, label, props = {}) => (
    <label className="block text-xs text-gray-500">{label}
      <input value={v[key] || ""} onChange={(e) => setV({ ...v, [key]: e.target.value })} className={`${inputCls} mt-1`} {...props} />
    </label>
  );
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave(v); }} className="p-5 bg-white rounded-2xl border border-[#24c2c2]/40 space-y-3">
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {field("name", "School name *", { required: true, autoFocus: true })}
        <label className="block text-xs text-gray-500">State *
          <select required value={v.state} onChange={(e) => setV({ ...v, state: e.target.value })} className={`${inputCls} mt-1`}>
            <option value="">Select state</option>
            {NIGERIAN_STATES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        {field("lga", "LGA")}
        {field("type", "Type")}
        <label className="block text-xs text-gray-500">Ownership
          <select value={v.ownership || ""} onChange={(e) => setV({ ...v, ownership: e.target.value })} className={`${inputCls} mt-1`}>
            <option value="">—</option>
            {OWNERSHIP.map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
        <label className="block text-xs text-gray-500">Status
          <select value={v.status} onChange={(e) => setV({ ...v, status: e.target.value })} className={`${inputCls} mt-1`}>
            <option value="active">Active</option>
            <option value="inactive">Inactive (hidden)</option>
          </select>
        </label>
        {field("address", "Address")}
        {field("phone", "Phone")}
        {field("email", "Email", { type: "email" })}
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs text-gray-600 bg-white border border-gray-200 rounded-lg"><X size={13} /> Cancel</button>
        <button type="submit" disabled={saving} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#24c2c2] rounded-lg disabled:opacity-60">
          {saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} Save
        </button>
      </div>
    </form>
  );
}

export default function SchoolsPage() {
  const { openConfirm } = useUIStore();
  const { user } = useAuthStore();
  const canDelete = ["superAdmin", "admin"].includes(user?.role);

  const [filters, setFilters] = useState({ state: "", search: "", page: 1 });
  const [result, setResult] = useState({ data: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef(null);
  const timer = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setResult(await api.listSchools({ state: filters.state || undefined, search: filters.search || undefined, page: filters.page, limit: 20 }));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);
  useEffect(() => { load(); }, [load]);

  const save = async (values) => {
    setSaving(true);
    try {
      if (editing && editing !== "new") await api.updateSchool(editing._id, values);
      else await api.createSchool(values);
      toast.success(editing === "new" ? "School added" : "Saved");
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = (s) =>
    openConfirm({
      title: "Delete school",
      message: `Remove “${s.name}” from the directory?`,
      danger: true,
      confirmLabel: "Delete",
      onConfirm: async () => {
        try {
          await api.deleteSchool(s._id);
          toast.success("Deleted");
          load();
        } catch (err) {
          toast.error(err.message);
        }
      },
    });

  const onImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImporting(true);
    try {
      const [header, ...rows] = parseCsv(await file.text());
      const cols = header.map((h) => h.trim().toLowerCase());
      if (!cols.includes("name") || !cols.includes("state")) throw new Error("The CSV needs at least “name” and “state” columns");
      const schools = rows.map((r) => Object.fromEntries(cols.map((c, i) => [c, (r[i] || "").trim()])).valueOf());
      let created = 0;
      const errors = [];
      for (let i = 0; i < schools.length; i += 2000) {
        const res = await api.importSchools(schools.slice(i, i + 2000));
        created += res.created;
        errors.push(...res.errors.map((er) => ({ ...er, row: er.row + i })));
      }
      if (errors.length) toast.error(`${created} imported, ${errors.length} skipped (first: row ${errors[0].row} — ${errors[0].message})`, { duration: 8000 });
      else toast.success(`${created} schools imported`);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = () => {
    const csv = `${CSV_COLUMNS.join(",")}\n"Government Science College",Kano,Nassarawa,Senior Secondary,State,active,"1 School Road",08000000000,info@example.ng\n`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "schools-template.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const columns = [
    { header: "School", render: (s) => <div><p className="font-medium text-gray-800">{s.name}</p><p className="text-[11px] text-gray-400">{s.type || "—"}</p></div> },
    { header: "State / LGA", render: (s) => <span className="text-xs text-gray-600">{s.state}{s.lga ? ` · ${s.lga}` : ""}</span> },
    { header: "Ownership", render: (s) => <span className="text-xs text-gray-500">{s.ownership || "—"}</span> },
    { header: "Status", render: (s) => <span className={`px-2 py-0.5 text-[11px] font-semibold rounded-full ${s.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-gray-200 text-gray-600"}`}>{s.status}</span> },
    {
      header: "", render: (s) => (
        <div className="flex justify-end gap-1">
          <button onClick={() => setEditing(s)} title="Edit" className="p-1.5 text-gray-400 hover:text-[#0e4f6b] hover:bg-gray-100 rounded-lg"><Pencil size={14} /></button>
          {canDelete && <button onClick={() => remove(s)} title="Delete" className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"><Trash2 size={14} /></button>}
        </div>
      ),
    },
  ];

  return (
    <div>
      <DashboardHeader title="Schools Directory" subtitle="Schools listed on the public directory" />
      <div className="p-4 sm:p-6 max-w-[1400px] space-y-5">
        {editing && <SchoolForm key={editing._id || "new"} initial={editing === "new" ? EMPTY : editing} onSave={save} onCancel={() => setEditing(null)} saving={saving} />}

        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                placeholder="Search by name or LGA…"
                aria-label="Search schools"
                onChange={(e) => {
                  clearTimeout(timer.current);
                  const search = e.target.value.trim();
                  timer.current = setTimeout(() => setFilters((f) => ({ ...f, search, page: 1 })), 300);
                }}
                className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24c2c2]"
              />
            </div>
            <select value={filters.state} onChange={(e) => setFilters((f) => ({ ...f, state: e.target.value, page: 1 }))} aria-label="Filter by state" className="px-3 py-2 text-sm border border-gray-200 rounded-xl">
              <option value="">All states</option>
              {NIGERIAN_STATES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <div className="flex gap-2 ml-auto">
              <button onClick={downloadTemplate} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl"><Download size={14} /> CSV template</button>
              <button onClick={() => fileRef.current?.click()} disabled={importing} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl disabled:opacity-60">
                {importing ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} Import CSV
              </button>
              <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={onImport} />
              <button onClick={() => setEditing("new")} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#24c2c2] hover:bg-[#1da8a8] rounded-xl"><Plus size={14} /> Add school</button>
            </div>
          </div>
          <DataTable
            columns={columns}
            data={result.data}
            isLoading={loading}
            pagination={result.pagination}
            onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
            emptyText={filters.search || filters.state ? "No schools match" : "No schools yet"}
            emptyArt={filters.search ? "search" : "school"}
            emptyHint={filters.search || filters.state ? "Try another name, LGA or state." : "Add a school, or import many at once from a CSV file."}
          />
        </div>
      </div>
    </div>
  );
}
