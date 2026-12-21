import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Plus, Search, RefreshCw, Pencil, Trash2, ExternalLink, Eye, FileText, Newspaper, CalendarClock } from "lucide-react";
import toast from "react-hot-toast";
import DashboardHeader from "@/components/dashboard/layout/DashboardHeader";
import DataTable from "@/components/dashboard/ui/DataTable";
import StatsCard from "@/components/dashboard/ui/StatsCard";
import { useUIStore } from "@/store/uiStore";
import { useAuthStore } from "@/store/authStore";
import * as api from "./postApi";
import { POST_TYPES } from "./PostEditor";

const TABS = [
  { key: "", label: "All" },
  { key: "published", label: "Published" },
  { key: "draft", label: "Drafts" },
  { key: "archived", label: "Archived" },
];

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) : "—");

function StatusPill({ post }) {
  if (post.status === "published") {
    const scheduled = new Date(post.publishedAt) > new Date();
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-full ${scheduled ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>
        {scheduled && <CalendarClock size={11} />}
        {scheduled ? "Scheduled" : "Live"}
      </span>
    );
  }
  return (
    <span className={`px-2 py-0.5 text-[11px] font-semibold rounded-full ${post.status === "draft" ? "bg-blue-100 text-blue-700" : "bg-gray-200 text-gray-600"}`}>
      {post.status === "draft" ? "Draft" : "Archived"}
    </span>
  );
}

/** List / search / manage posts of one type (news or press releases). */
export default function PostsManager({ type }) {
  const meta = POST_TYPES[type];
  const { openConfirm } = useUIStore();
  const { user } = useAuthStore();
  const canDelete = ["superAdmin", "admin"].includes(user?.role);
  const canEdit = ["superAdmin", "admin", "editor"].includes(user?.role);

  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ data: [], pagination: null, counts: [] });
  const [loading, setLoading] = useState(true);
  const searchTimer = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listPosts({ type, status: status || undefined, search: search || undefined, page, limit: 15 });
      setState(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [type, status, search, page]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const c = { "": 0, published: 0, draft: 0, archived: 0 };
    for (const row of state.counts || []) {
      if (row.type !== type) continue;
      c[row.status] = row.n;
      c[""] += row.n;
    }
    return c;
  }, [state.counts, type]);

  const onSearch = (value) => {
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setPage(1);
      setSearch(value.trim());
    }, 300);
  };

  const onDelete = (post) =>
    openConfirm({
      title: `Delete ${meta.label.toLowerCase()}`,
      message: `“${post.title}” will be permanently removed from the website.`,
      danger: true,
      confirmLabel: "Delete",
      onConfirm: async () => {
        try {
          await api.deletePost(post._id);
          toast.success("Deleted");
          load();
        } catch (err) {
          toast.error(err.message);
        }
      },
    });

  const columns = [
    {
      header: meta.label,
      render: (p) => (
        <div className="flex items-center gap-3 min-w-[260px]">
          <div className="w-16 h-11 shrink-0 rounded-lg overflow-hidden bg-gray-100">
            {p.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.imageUrl} alt="" className="w-full h-full object-cover" loading="lazy" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-300"><FileText size={16} /></div>
            )}
          </div>
          <div className="min-w-0">
            <Link href={`${meta.base}/${p._id}`} className="font-medium text-gray-800 hover:text-[#1a9999] line-clamp-2">
              {p.title}
            </Link>
            <p className="text-[11px] text-gray-400 truncate">
              {type === "press-release" ? p.sourceName || p.sourceDomain || "—" : p.author?.name || "No author"}
              {p.featured && " · Featured"}{p.breaking && " · Breaking"}
            </p>
          </div>
        </div>
      ),
    },
    { header: "Status", render: (p) => <StatusPill post={p} /> },
    { header: "Category", render: (p) => <span className="text-xs text-gray-500">{p.categories.map((c) => c.title).join(", ") || "—"}</span> },
    { header: "Date", render: (p) => <span className="text-xs text-gray-500 whitespace-nowrap">{fmtDate(p.publishedAt || p.updatedAt)}</span> },
    { header: "Views", render: (p) => <span className="text-xs text-gray-500 tabular-nums">{p.views.toLocaleString()}</span> },
    {
      header: "",
      render: (p) => (
        <div className="flex items-center justify-end gap-1">
          {p.status === "published" && (
            <a href={`${meta.publicBase}/${p.slug}`} target="_blank" rel="noreferrer" title="View on website" className="p-1.5 text-gray-400 hover:text-[#24c2c2] hover:bg-[#24c2c2]/10 rounded-lg">
              <ExternalLink size={14} />
            </a>
          )}
          {canEdit && (
            <Link href={`${meta.base}/${p._id}`} title="Edit" className="p-1.5 text-gray-400 hover:text-[#0e4f6b] hover:bg-gray-100 rounded-lg">
              <Pencil size={14} />
            </Link>
          )}
          {canDelete && (
            <button onClick={() => onDelete(p)} title="Delete" className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg">
              <Trash2 size={14} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <DashboardHeader title={meta.plural} subtitle={type === "news" ? "Write and publish NSSEC news articles" : "Track NSSEC coverage in the press"} />
      <div className="p-4 sm:p-6 space-y-6 max-w-[1400px]">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <StatsCard icon={type === "news" ? Newspaper : FileText} label="Total" value={counts[""].toLocaleString()} color="teal" delay={0} />
          <StatsCard icon={Eye} label="Live" value={counts.published.toLocaleString()} color="green" delay={0.05} />
          <StatsCard icon={Pencil} label="Drafts" value={counts.draft.toLocaleString()} color="blue" delay={0.1} />
          <StatsCard icon={FileText} label="Archived" value={counts.archived.toLocaleString()} color="amber" delay={0.15} />
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                placeholder={`Search ${meta.plural.toLowerCase()}…`}
                onChange={(e) => onSearch(e.target.value)}
                aria-label="Search"
                className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24c2c2]"
              />
            </div>
            <div className="flex gap-1 flex-wrap">
              {TABS.map((t) => (
                <button
                  key={t.key || "all"}
                  onClick={() => { setStatus(t.key); setPage(1); }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${status === t.key ? "bg-[#24c2c2] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
                >
                  {t.label} <span className="opacity-70">({counts[t.key] ?? 0})</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2 ml-auto">
              <button onClick={load} title="Refresh" className="p-2 text-gray-500 hover:bg-gray-100 rounded-xl"><RefreshCw size={15} /></button>
              {canEdit && (
                <Link href={`${meta.base}/new`} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#24c2c2] hover:bg-[#1da8a8] rounded-xl">
                  <Plus size={14} /> New {meta.label.toLowerCase()}
                </Link>
              )}
            </div>
          </div>

          <DataTable
            columns={columns}
            data={state.data}
            isLoading={loading}
            pagination={state.pagination}
            onPageChange={setPage}
            emptyText={search ? "No posts match your search" : `No ${meta.plural.toLowerCase()} yet`}
            emptyArt={search ? "search" : "documents"}
            emptyHint={search ? "Try different keywords." : "Create the first one — it will appear on the website once published."}
          />
        </div>
      </div>
    </div>
  );
}
