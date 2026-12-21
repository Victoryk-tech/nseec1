import { useEffect, useMemo, useRef, useState } from "react";
import { FolderTree, Tags, UserSquare2, Globe, Plus, Pencil, Trash2, Check, X, Loader2, Search, ImagePlus } from "lucide-react";
import toast from "react-hot-toast";
import DashboardHeader from "@/components/dashboard/layout/DashboardHeader";
import { useUIStore } from "@/store/uiStore";
import { useAuthStore } from "@/store/authStore";
import * as api from "@/components/dashboard/posts/postApi";
import EmptyState from "@/components/dashboard/ui/EmptyState";

// Field layout per taxonomy kind.
const KINDS = {
  categories: {
    label: "Categories", single: "Category", icon: FolderTree,
    hint: "Broad sections (e.g. Education Policy, Partnerships). Each gets its own page at /category/…",
    fields: [{ key: "title", label: "Name", required: true }, { key: "description", label: "Description", textarea: true }],
  },
  tags: {
    label: "Tags", single: "Tag", icon: Tags,
    hint: "Specific topics that connect related stories. Each gets its own page at /tag/…",
    fields: [{ key: "title", label: "Name", required: true }, { key: "description", label: "Description", textarea: true }],
  },
  authors: {
    label: "Authors", single: "Author", icon: UserSquare2,
    hint: "Bylines shown on news articles.",
    fields: [
      { key: "name", label: "Name", required: true },
      { key: "role", label: "Role / title" },
      { key: "bio", label: "Short bio", textarea: true },
      { key: "imageUrl", label: "Photo", image: true },
    ],
  },
  sources: {
    label: "News sources", single: "Source", icon: Globe,
    hint: "Outlets that publish NSSEC coverage. Added automatically when you save a press release.",
    fields: [{ key: "name", label: "Name", required: true }, { key: "domain", label: "Domain (e.g. vanguardngr.com)" }, { key: "website", label: "Website" }],
  },
};

const inputCls = "w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24c2c2] bg-white";

function ItemForm({ kind, initial, onSave, onCancel, saving }) {
  const cfg = KINDS[kind];
  const [values, setValues] = useState(() => Object.fromEntries(cfg.fields.map((f) => [f.key, initial?.[f.key] || ""])));
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const { url, publicId } = await api.uploadPostImage(file);
      setValues((v) => ({ ...v, imageUrl: url, imageCloudinaryId: publicId }));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); onSave(values); }}
      className="p-4 bg-[#24c2c2]/5 border border-[#24c2c2]/30 rounded-xl space-y-3"
    >
      <div className="grid sm:grid-cols-2 gap-3">
        {cfg.fields.map((f) =>
          f.image ? (
            <div key={f.key} className="flex items-center gap-3">
              {values.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={values.imageUrl} alt="" className="w-12 h-12 rounded-full object-cover border" />
              ) : (
                <div className="w-12 h-12 rounded-full bg-gray-100" />
              )}
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-white border border-gray-200 rounded-lg hover:bg-gray-50">
                {uploading ? <Loader2 size={13} className="animate-spin" /> : <ImagePlus size={13} />} {values.imageUrl ? "Change photo" : "Upload photo"}
              </button>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={upload} />
            </div>
          ) : (
            <label key={f.key} className={`block text-xs text-gray-500 ${f.textarea ? "sm:col-span-2" : ""}`}>
              {f.label}{f.required && " *"}
              {f.textarea ? (
                <textarea rows={2} value={values[f.key]} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} className={`${inputCls} mt-1`} />
              ) : (
                <input value={values[f.key]} required={f.required} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} className={`${inputCls} mt-1`} autoFocus={f.required} />
              )}
            </label>
          )
        )}
      </div>
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onCancel} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs text-gray-600 bg-white border border-gray-200 rounded-lg"><X size={13} /> Cancel</button>
        <button type="submit" disabled={saving || uploading} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#24c2c2] rounded-lg disabled:opacity-60">
          {saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} Save
        </button>
      </div>
    </form>
  );
}

export default function TaxonomyPage() {
  const { openConfirm } = useUIStore();
  const { user } = useAuthStore();
  const canEdit = ["superAdmin", "admin", "editor"].includes(user?.role);
  const canDelete = ["superAdmin", "admin"].includes(user?.role);

  const [tab, setTab] = useState("categories");
  const [data, setData] = useState({ categories: [], tags: [], authors: [], sources: [] });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // item id or "new"
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("");

  const load = () =>
    api.getTaxonomy()
      .then(setData)
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const cfg = KINDS[tab];
  const nameKey = cfg.fields[0].key;
  const items = useMemo(
    () => data[tab].filter((i) => i[nameKey].toLowerCase().includes(filter.trim().toLowerCase())),
    [data, tab, filter, nameKey]
  );

  const save = async (values, item) => {
    setSaving(true);
    try {
      if (item) await api.updateTaxonomyItem(tab, item._id, values);
      else await api.createTaxonomyItem(tab, values);
      toast.success(item ? "Saved" : `${cfg.single} added`);
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = (item) =>
    openConfirm({
      title: `Delete ${cfg.single.toLowerCase()}`,
      message: item.postCount
        ? `“${item[nameKey]}” is used by ${item.postCount} post(s). It will be removed from them.`
        : `Delete “${item[nameKey]}”?`,
      danger: true,
      confirmLabel: "Delete",
      onConfirm: async () => {
        try {
          await api.deleteTaxonomyItem(tab, item._id);
          toast.success("Deleted");
          load();
        } catch (err) {
          toast.error(err.message);
        }
      },
    });

  return (
    <div>
      <DashboardHeader title="Categories & Tags" subtitle="Organise news and press releases" />
      <div className="p-4 sm:p-6 max-w-[1100px] space-y-5">
        <div className="flex flex-wrap gap-2">
          {Object.entries(KINDS).map(([key, k]) => {
            const Icon = k.icon;
            return (
              <button
                key={key}
                onClick={() => { setTab(key); setEditing(null); setFilter(""); }}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition-colors ${tab === key ? "bg-[#082c2c] text-white" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"}`}
              >
                <Icon size={15} /> {k.label}
                <span className={`text-xs ${tab === key ? "text-white/70" : "text-gray-400"}`}>{data[key].length}</span>
              </button>
            );
          })}
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs text-gray-500 flex-1 min-w-[220px]">{cfg.hint}</p>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter…" aria-label="Filter" className="pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24c2c2]" />
            </div>
            {canEdit && (
              <button onClick={() => setEditing("new")} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#24c2c2] hover:bg-[#1da8a8] rounded-xl">
                <Plus size={14} /> Add {cfg.single.toLowerCase()}
              </button>
            )}
          </div>

          {editing === "new" && <ItemForm kind={tab} onSave={(v) => save(v)} onCancel={() => setEditing(null)} saving={saving} />}

          {loading ? (
            <div className="py-10 flex justify-center text-gray-400"><Loader2 className="animate-spin" /></div>
          ) : items.length === 0 ? (
            <EmptyState
              art={filter ? "search" : "tags"}
              size="sm"
              title={filter ? "Nothing matches that filter" : `No ${cfg.label.toLowerCase()} yet`}
              description={filter ? "Try a different word." : cfg.hint}
            />
          ) : (
            <ul className="divide-y divide-gray-100">
              {items.map((item) =>
                editing === item._id ? (
                  <li key={item._id} className="py-3">
                    <ItemForm kind={tab} initial={item} onSave={(v) => save(v, item)} onCancel={() => setEditing(null)} saving={saving} />
                  </li>
                ) : (
                  <li key={item._id} className="py-3 flex items-center gap-3">
                    {tab === "authors" && (
                      item.imageUrl
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={item.imageUrl} alt="" className="w-9 h-9 rounded-full object-cover" />
                        : <div className="w-9 h-9 rounded-full bg-gray-100" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800">{item[nameKey]}</p>
                      <p className="text-xs text-gray-400 truncate">
                        {item.slug && (tab === "categories" || tab === "tags") && `/${tab === "tags" ? "tag" : "category"}/${item.slug} · `}
                        {item.role || item.domain || item.description || ""}
                      </p>
                    </div>
                    <span className="text-xs text-gray-400 whitespace-nowrap">{item.postCount} post{item.postCount === 1 ? "" : "s"}</span>
                    {canEdit && (
                      <button onClick={() => setEditing(item._id)} title="Edit" className="p-1.5 text-gray-400 hover:text-[#0e4f6b] hover:bg-gray-100 rounded-lg"><Pencil size={14} /></button>
                    )}
                    {canDelete && (
                      <button onClick={() => remove(item)} title="Delete" className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"><Trash2 size={14} /></button>
                    )}
                  </li>
                )
              )}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
