import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowLeft, Save, Send, ExternalLink, ImagePlus, Trash2, Loader2, Plus, X, Globe, Search,
  Star, Zap, TrendingUp, Link2, RefreshCw, Calendar,
} from "lucide-react";
import toast from "react-hot-toast";
import DashboardHeader from "@/components/dashboard/layout/DashboardHeader";
import { useAuthStore } from "@/store/authStore";
import * as api from "./postApi";

// The editor is browser-only; load it lazily so the dashboard shell stays fast.
const RichTextEditor = dynamic(() => import("./RichTextEditor"), {
  ssr: false,
  loading: () => <div className="min-h-[480px] rounded-2xl border border-gray-200 bg-gray-50 animate-pulse" />,
});

export const POST_TYPES = {
  news: { label: "News article", plural: "NSSEC News", base: "/dashboard/nssec-news", publicBase: "/media/nssec-news" },
  "press-release": { label: "Press release", plural: "Press Releases", base: "/dashboard/press-release", publicBase: "/media/press-release" },
};

const slugify = (s) =>
  String(s || "").toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 120);

// datetime-local <-> ISO
const toLocalInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const EMPTY = {
  title: "", slug: "", status: "draft", excerpt: "", summary: "", bodyHtml: "",
  featuredImageUrl: "", featuredImageCloudinaryId: "", featuredImageAlt: "",
  authorId: "", categoryIds: [], tagIds: [], hashtags: [],
  featured: false, breaking: false, trending: false,
  sourceUrl: "", sourceName: "", urlMetadata: null,
  seoTitle: "", seoDescription: "", seoKeywords: [], publishedAt: "",
};

function fromPost(p) {
  return {
    ...EMPTY,
    title: p.title || "", slug: p.slug || "", status: p.status, excerpt: p.excerpt || "", summary: p.summary || "",
    bodyHtml: p.bodyHtml || "", featuredImageUrl: p.featuredImageUrl || "",
    featuredImageCloudinaryId: p.featuredImageCloudinaryId || "", featuredImageAlt: p.featuredImageAlt || "",
    authorId: p.author?._id || "", categoryIds: p.categories.map((c) => c._id), tagIds: p.tags.map((t) => t._id),
    hashtags: p.hashtags || [], featured: !!p.featured, breaking: !!p.breaking, trending: !!p.trending,
    sourceUrl: p.sourceUrl || "", sourceName: p.sourceName || "", urlMetadata: p.urlMetadata || null,
    seoTitle: p.seoTitle || "", seoDescription: p.seoDescription || "", seoKeywords: p.seoKeywords || [],
    publishedAt: toLocalInput(p.publishedAt),
  };
}

// ── Small building blocks ────────────────────────────────────────────────────
function Panel({ title, icon: Icon, children, right }) {
  return (
    <section className="bg-white rounded-2xl border border-gray-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-800">
          {Icon && <Icon size={15} className="text-[#24c2c2]" />}
          {title}
        </h3>
        {right}
      </div>
      {children}
    </section>
  );
}

const inputCls =
  "w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24c2c2] bg-white";

function Counter({ value, max }) {
  const n = value?.length || 0;
  return <span className={`text-[11px] tabular-nums ${n > max ? "text-red-500" : "text-gray-400"}`}>{n}/{max}</span>;
}

/** Comma/Enter separated chips (hashtags, SEO keywords). */
function ChipInput({ value, onChange, placeholder, prefix = "" }) {
  const [draft, setDraft] = useState("");
  const add = (raw) => {
    const items = raw.split(",").map((s) => s.trim().replace(/^#/, "")).filter(Boolean);
    if (items.length) onChange([...new Set([...value, ...items])]);
    setDraft("");
  };
  return (
    <div className="flex flex-wrap gap-1.5 p-2 border border-gray-200 rounded-xl focus-within:ring-2 focus-within:ring-[#24c2c2]">
      {value.map((v) => (
        <span key={v} className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-[#24c2c2]/10 text-[#0e4f6b] rounded-lg">
          {prefix}{v}
          <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(value.filter((x) => x !== v))}><X size={11} /></button>
        </span>
      ))}
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(draft); }
          if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={() => draft && add(draft)}
        placeholder={value.length ? "" : placeholder}
        className="flex-1 min-w-[100px] text-sm outline-none bg-transparent"
      />
    </div>
  );
}

/** Pick existing terms or create a new one inline. */
function TermPicker({ kind, label, items, selected, onChange, onCreated }) {
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const field = kind === "authors" ? "name" : "title";
  const matches = items.filter(
    (t) => !selected.includes(t._id) && t[field].toLowerCase().includes(query.trim().toLowerCase())
  );
  const exact = items.some((t) => t[field].toLowerCase() === query.trim().toLowerCase());

  const create = async () => {
    if (!query.trim()) return;
    setBusy(true);
    try {
      const item = await api.createTaxonomyItem(kind, { [field]: query.trim() });
      onCreated(item);
      onChange([...selected, item._id]);
      setQuery("");
      toast.success(`${label} “${item[field]}” created`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {selected.map((id) => {
          const t = items.find((x) => x._id === id);
          if (!t) return null;
          return (
            <span key={id} className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[#0e4f6b] text-white rounded-lg">
              {t[field]}
              <button type="button" aria-label={`Remove ${t[field]}`} onClick={() => onChange(selected.filter((x) => x !== id))}><X size={11} /></button>
            </span>
          );
        })}
        {!selected.length && <span className="text-xs text-gray-400">None selected</span>}
      </div>
      <div className="relative">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (matches[0] && matches[0][field].toLowerCase() === query.trim().toLowerCase()) {
                onChange([...selected, matches[0]._id]);
                setQuery("");
              } else if (!exact) create();
            }
          }}
          placeholder={`Search or add ${label.toLowerCase()}…`}
          className={inputCls}
        />
        {query.trim() && (
          <div className="absolute z-20 mt-1 w-full max-h-52 overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-lg">
            {matches.slice(0, 8).map((t) => (
              <button
                key={t._id}
                type="button"
                onClick={() => { onChange([...selected, t._id]); setQuery(""); }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50"
              >
                {t[field]}
              </button>
            ))}
            {!exact && (
              <button type="button" disabled={busy} onClick={create} className="w-full text-left px-3 py-2 text-sm text-[#0e4f6b] font-medium hover:bg-[#24c2c2]/10 flex items-center gap-1.5">
                {busy ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />} Create “{query.trim()}”
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Editor ───────────────────────────────────────────────────────────────────
export default function PostEditor({ type, postId }) {
  const router = useRouter();
  const meta = POST_TYPES[type];
  const { user } = useAuthStore();
  const canDelete = ["superAdmin", "admin"].includes(user?.role);

  const [form, setForm] = useState(EMPTY);
  const [post, setPost] = useState(null);
  const [taxonomy, setTaxonomy] = useState({ categories: [], tags: [], authors: [], sources: [] });
  const [loading, setLoading] = useState(!!postId);
  const [saving, setSaving] = useState(null); // "draft" | "publish" | null
  const [uploading, setUploading] = useState(false);
  const [fetchingLink, setFetchingLink] = useState(false);
  const [notify, setNotify] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!!postId);
  const [dirty, setDirty] = useState(false);
  const fileRef = useRef(null);

  const set = useCallback((patch) => {
    setForm((f) => ({ ...f, ...patch }));
    setDirty(true);
  }, []);

  // Load taxonomy + the post being edited
  useEffect(() => {
    api.getTaxonomy().then(setTaxonomy).catch((e) => toast.error(e.message));
  }, []);
  useEffect(() => {
    if (!postId) return;
    setLoading(true);
    api.getPost(postId)
      .then((p) => {
        if (p.type !== type) {
          router.replace(`${POST_TYPES[p.type].base}/${p._id}`);
          return;
        }
        setPost(p);
        setForm(fromPost(p));
        setDirty(false);
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [postId, type]);

  // Default the author on new posts.
  useEffect(() => {
    if (!postId && !form.authorId && taxonomy.authors.length === 1) {
      setForm((f) => ({ ...f, authorId: taxonomy.authors[0]._id }));
    }
  }, [taxonomy.authors, postId]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    const beforeUnload = (e) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    const onRoute = (url) => {
      if (dirty && !url.startsWith(router.asPath) && !window.confirm("You have unsaved changes. Leave without saving?")) {
        router.events.emit("routeChangeError");
        throw "Route change aborted (unsaved changes)";
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    router.events.on("routeChangeStart", onRoute);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      router.events.off("routeChangeStart", onRoute);
    };
  }, [dirty, router]);

  const save = useCallback(
    async (mode) => {
      if (!form.title.trim()) return toast.error("Add a headline first");
      if (type === "press-release" && !form.sourceUrl.trim()) return toast.error("Add the link to the published coverage");
      const status = mode === "publish" ? "published" : mode === "draft" ? "draft" : form.status;
      if (status === "published" && type === "news" && !form.bodyHtml.trim()) return toast.error("The article body is empty");

      const body = {
        ...form,
        type,
        status,
        slug: form.slug || slugify(form.title),
        authorId: form.authorId || null,
        publishedAt: form.publishedAt ? new Date(form.publishedAt).toISOString() : status === "published" ? undefined : null,
        notifySubscribers: notify,
      };
      if (!postId && !form.publishedAt) delete body.publishedAt;

      setSaving(mode);
      try {
        const saved = postId ? await api.updatePost(postId, body) : await api.createPost(body);
        setPost(saved);
        setForm(fromPost(saved));
        setDirty(false);
        const scheduled = saved.status === "published" && new Date(saved.publishedAt) > new Date();
        toast.success(
          saved.status === "published"
            ? scheduled ? `Scheduled for ${new Date(saved.publishedAt).toLocaleString()}` : "Published — it's live on the website"
            : saved.status === "archived" ? "Archived" : "Draft saved"
        );
        if (!postId) router.replace(`${meta.base}/${saved._id}`);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setSaving(null);
      }
    },
    [form, type, postId, notify, meta.base, router]
  );

  // Ctrl/Cmd + S saves without changing status.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        save("save");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save]);

  const onTitle = (title) => set(slugTouched ? { title } : { title, slug: slugify(title) });

  const onPickImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const { url, publicId } = await api.uploadPostImage(file);
      set({ featuredImageUrl: url, featuredImageCloudinaryId: publicId, featuredImageAlt: form.featuredImageAlt || form.title });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const fetchLink = async () => {
    if (!/^https?:\/\//i.test(form.sourceUrl)) return toast.error("Enter a full link starting with https://");
    setFetchingLink(true);
    try {
      const m = await api.fetchLinkPreview(form.sourceUrl);
      const urlMetadata = { title: m.title || null, description: m.description || null, image: m.image || null, siteName: m.siteName || null, favicon: m.favicon || null };
      set({
        urlMetadata,
        title: form.title || m.title || "",
        slug: form.slug || slugify(m.title || ""),
        sourceName: form.sourceName || m.siteName || "",
        summary: form.summary || m.description || "",
        excerpt: form.excerpt || m.description || "",
      });
      toast.success("Details pulled from the article");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setFetchingLink(false);
    }
  };

  const remove = () => {
    if (!window.confirm(`Delete “${form.title}” permanently? This cannot be undone.`)) return;
    api.deletePost(postId)
      .then(() => {
        setDirty(false);
        toast.success("Deleted");
        router.push(meta.base);
      })
      .catch((e) => toast.error(e.message));
  };

  const liveUrl = post?.status === "published" ? `${meta.publicBase}/${post.slug}` : null;
  const isScheduled = form.status === "published" && form.publishedAt && new Date(form.publishedAt) > new Date();
  const seoTitle = form.seoTitle || form.title;
  const seoDesc = form.seoDescription || form.excerpt || form.summary;
  const previewImage = form.featuredImageUrl || form.urlMetadata?.image;

  const statusBadge = useMemo(() => {
    if (!post) return { text: "New", cls: "bg-gray-100 text-gray-600" };
    if (post.status === "published") {
      return new Date(post.publishedAt) > new Date()
        ? { text: "Scheduled", cls: "bg-amber-100 text-amber-700" }
        : { text: "Published", cls: "bg-emerald-100 text-emerald-700" };
    }
    return post.status === "archived" ? { text: "Archived", cls: "bg-gray-200 text-gray-600" } : { text: "Draft", cls: "bg-blue-100 text-blue-700" };
  }, [post]);

  if (loading) {
    return (
      <div>
        <DashboardHeader title={meta.plural} subtitle="Loading…" />
        <div className="p-6 flex items-center gap-2 text-sm text-gray-500"><Loader2 size={16} className="animate-spin" /> Loading post…</div>
      </div>
    );
  }

  return (
    <div>
      <DashboardHeader title={postId ? `Edit ${meta.label.toLowerCase()}` : `New ${meta.label.toLowerCase()}`} subtitle={meta.plural} />
      <div className="p-4 sm:p-6 max-w-[1400px]">
        {/* Top bar */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <Link href={meta.base} className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800">
            <ArrowLeft size={15} /> All {meta.plural.toLowerCase()}
          </Link>
          <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${statusBadge.cls}`}>{statusBadge.text}</span>
          {dirty && <span className="text-xs text-amber-600">Unsaved changes</span>}
          <div className="ml-auto flex flex-wrap gap-2">
            {liveUrl && (
              <a href={liveUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl">
                <ExternalLink size={14} /> View live
              </a>
            )}
            {form.status !== "published" && (
              <button type="button" onClick={() => save("draft")} disabled={!!saving} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl disabled:opacity-60">
                {saving === "draft" ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save draft
              </button>
            )}
            <button type="button" onClick={() => save(form.status === "published" ? "save" : "publish")} disabled={!!saving} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#24c2c2] hover:bg-[#1da8a8] rounded-xl disabled:opacity-60">
              {saving && saving !== "draft" ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              {form.status === "published" ? "Update" : isScheduled ? "Schedule" : "Publish"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-6">
          {/* ── Main column ───────────────────────────────────────────── */}
          <div className="space-y-5 min-w-0">
            <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
              <div>
                <label htmlFor="pe-title" className="sr-only">Headline</label>
                <textarea
                  id="pe-title"
                  rows={2}
                  value={form.title}
                  onChange={(e) => onTitle(e.target.value.replace(/\n/g, " "))}
                  placeholder="Headline"
                  className="w-full resize-none text-2xl sm:text-3xl font-bold font-playfair text-gray-900 placeholder:text-gray-300 outline-none"
                />
                <div className="flex justify-end"><Counter value={form.title} max={110} /></div>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Globe size={13} className="shrink-0" />
                <span className="shrink-0 hidden sm:inline">nssec.gov.ng{meta.publicBase}/</span>
                <input
                  value={form.slug}
                  onChange={(e) => { setSlugTouched(true); set({ slug: slugify(e.target.value) }); }}
                  placeholder="url-slug"
                  aria-label="URL slug"
                  className="flex-1 min-w-0 px-2 py-1 border border-gray-200 rounded-lg text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#24c2c2]"
                />
              </div>
            </div>

            {type === "press-release" && (
              <Panel title="Published coverage" icon={Link2}>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    value={form.sourceUrl}
                    onChange={(e) => set({ sourceUrl: e.target.value.trim() })}
                    placeholder="https://www.vanguardngr.com/2026/…"
                    aria-label="Source article link"
                    className={inputCls}
                  />
                  <button type="button" onClick={fetchLink} disabled={fetchingLink || !form.sourceUrl} className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0e4f6b] hover:bg-[#0b3e54] rounded-xl disabled:opacity-50 shrink-0">
                    {fetchingLink ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} Fetch details
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 gap-3 mt-3">
                  <label className="text-xs text-gray-500">Publication name
                    <input value={form.sourceName} onChange={(e) => set({ sourceName: e.target.value })} placeholder="e.g. Vanguard Nigeria" className={`${inputCls} mt-1`} />
                  </label>
                  {form.urlMetadata?.image && (
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={form.urlMetadata.image} alt="" className="w-20 h-14 object-cover rounded-lg border" />
                      <p className="text-xs text-gray-500">Preview image from the article. Upload a featured image to override it.</p>
                    </div>
                  )}
                </div>
              </Panel>
            )}

            <Panel title="Summary" right={<Counter value={form.summary} max={300} />}>
              <textarea
                rows={3}
                value={form.summary}
                onChange={(e) => set({ summary: e.target.value })}
                placeholder="A short lead paragraph shown under the headline."
                className={inputCls}
              />
            </Panel>

            <div>
              <p className="text-sm font-semibold text-gray-800 mb-2">
                {type === "news" ? "Article" : "Statement / notes"}{" "}
                {type === "press-release" && <span className="font-normal text-gray-400">(optional)</span>}
              </p>
              <RichTextEditor value={form.bodyHtml} onChange={(html) => set({ bodyHtml: html })} />
            </div>
          </div>

          {/* ── Sidebar ───────────────────────────────────────────────── */}
          <aside className="space-y-5">
            <Panel title="Publishing" icon={Calendar}>
              <div className="space-y-3">
                <label className="block text-xs text-gray-500">Status
                  <select value={form.status} onChange={(e) => set({ status: e.target.value })} className={`${inputCls} mt-1`}>
                    <option value="draft">Draft (hidden)</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived (hidden)</option>
                  </select>
                </label>
                <label className="block text-xs text-gray-500">Publish date
                  <input type="datetime-local" value={form.publishedAt} onChange={(e) => set({ publishedAt: e.target.value })} className={`${inputCls} mt-1`} />
                  <span className="block mt-1 text-[11px] text-gray-400">Leave empty to use the moment you publish. A future date schedules it.</span>
                </label>
                {type === "press-release" && post?.status !== "published" && (
                  <label className="flex items-start gap-2 text-xs text-gray-600">
                    <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="mt-0.5 accent-[#24c2c2]" />
                    Email subscribers when this is published
                  </label>
                )}
                {postId && canDelete && (
                  <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 text-xs text-red-500 hover:text-red-600">
                    <Trash2 size={13} /> Delete permanently
                  </button>
                )}
              </div>
            </Panel>

            <Panel title="Featured image" icon={ImagePlus}>
              {form.featuredImageUrl ? (
                <div className="space-y-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={form.featuredImageUrl} alt={form.featuredImageAlt} className="w-full aspect-video object-cover rounded-xl border" />
                  <input value={form.featuredImageAlt} onChange={(e) => set({ featuredImageAlt: e.target.value })} placeholder="Describe the image (alt text)" className={inputCls} />
                  <div className="flex gap-2">
                    <button type="button" onClick={() => fileRef.current?.click()} className="flex-1 px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 rounded-lg">Replace</button>
                    <button type="button" onClick={() => set({ featuredImageUrl: "", featuredImageCloudinaryId: "" })} className="px-3 py-1.5 text-xs text-red-500 bg-red-50 hover:bg-red-100 rounded-lg">Remove</button>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="w-full aspect-video flex flex-col items-center justify-center gap-2 border-2 border-dashed border-gray-200 rounded-xl text-gray-400 hover:border-[#24c2c2] hover:text-[#24c2c2] transition-colors">
                  {uploading ? <Loader2 size={22} className="animate-spin" /> : <ImagePlus size={22} />}
                  <span className="text-xs">{uploading ? "Uploading to Cloudinary…" : "Upload image (JPG, PNG, WebP · max 10 MB)"}</span>
                </button>
              )}
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onPickImage} />
            </Panel>

            <Panel title="Categories">
              <TermPicker kind="categories" label="Category" items={taxonomy.categories} selected={form.categoryIds}
                onChange={(categoryIds) => set({ categoryIds })}
                onCreated={(item) => setTaxonomy((t) => ({ ...t, categories: [...t.categories, item] }))} />
            </Panel>

            <Panel title="Tags">
              <TermPicker kind="tags" label="Tag" items={taxonomy.tags} selected={form.tagIds}
                onChange={(tagIds) => set({ tagIds })}
                onCreated={(item) => setTaxonomy((t) => ({ ...t, tags: [...t.tags, item] }))} />
            </Panel>

            <Panel title="Author & highlights">
              <div className="space-y-3">
                <select value={form.authorId} onChange={(e) => set({ authorId: e.target.value })} aria-label="Author" className={inputCls}>
                  <option value="">No author</option>
                  {taxonomy.authors.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
                </select>
                <div className="grid grid-cols-3 gap-2">
                  {[["featured", "Featured", Star], ["breaking", "Breaking", Zap], ["trending", "Trending", TrendingUp]].map(([key, label, Icon]) => (
                    <button key={key} type="button" onClick={() => set({ [key]: !form[key] })}
                      className={`flex flex-col items-center gap-1 py-2 text-[11px] font-medium rounded-xl border transition-colors ${form[key] ? "bg-[#24c2c2] text-white border-[#24c2c2]" : "text-gray-500 border-gray-200 hover:border-[#24c2c2]"}`}>
                      <Icon size={14} /> {label}
                    </button>
                  ))}
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Hashtags</p>
                  <ChipInput value={form.hashtags} onChange={(hashtags) => set({ hashtags })} placeholder="NSSEC, Education…" prefix="#" />
                </div>
              </div>
            </Panel>

            <Panel title="Search engine (SEO)" icon={Search}>
              <div className="space-y-3">
                {/* Google result preview */}
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                  <p className="text-[11px] text-gray-500 truncate">nssec.gov.ng › {meta.publicBase.split("/").pop()} › {form.slug || "…"}</p>
                  <p className="text-[15px] leading-snug text-[#1a0dab] line-clamp-2">{seoTitle || "Your headline"}</p>
                  <p className="text-xs text-gray-600 line-clamp-2">{seoDesc || "Add a summary so search engines show a useful description."}</p>
                </div>
                <label className="block text-xs text-gray-500">
                  <span className="flex justify-between">SEO title <Counter value={form.seoTitle || form.title} max={60} /></span>
                  <input value={form.seoTitle} onChange={(e) => set({ seoTitle: e.target.value })} placeholder={form.title || "Defaults to the headline"} className={`${inputCls} mt-1`} />
                </label>
                <label className="block text-xs text-gray-500">
                  <span className="flex justify-between">Meta description <Counter value={seoDesc} max={160} /></span>
                  <textarea rows={3} value={form.seoDescription} onChange={(e) => set({ seoDescription: e.target.value })} placeholder="Defaults to the excerpt" className={`${inputCls} mt-1`} />
                </label>
                <label className="block text-xs text-gray-500">
                  <span className="flex justify-between">Card excerpt <Counter value={form.excerpt} max={220} /></span>
                  <textarea rows={2} value={form.excerpt} onChange={(e) => set({ excerpt: e.target.value })} placeholder="Shown on news cards. Generated from the article if empty." className={`${inputCls} mt-1`} />
                </label>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Keywords</p>
                  <ChipInput value={form.seoKeywords} onChange={(seoKeywords) => set({ seoKeywords })} placeholder="senior secondary education, NSSEC…" />
                </div>
                {!previewImage && <p className="text-[11px] text-amber-600">Tip: add a featured image so shares on WhatsApp, Facebook and X show a picture.</p>}
              </div>
            </Panel>
          </aside>
        </div>
      </div>
    </div>
  );
}
