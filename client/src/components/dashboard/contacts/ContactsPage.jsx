import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, RefreshCw, Trash2, MessageSquare, X, ChevronRight, MailOpen, Mail, Archive, Clock, AtSign } from "lucide-react";
import { useContactStore } from "@/store/contactStore";
import { useUIStore } from "@/store/uiStore";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";
import useSelection from "@/hooks/useSelection";
import BulkActionBar from "@/components/dashboard/ui/BulkActionBar";
import DashboardHeader from "@/components/dashboard/layout/DashboardHeader";
import DataTable from "@/components/dashboard/ui/DataTable";
import Badge from "@/components/dashboard/ui/Badge";
import StatsCard from "@/components/dashboard/ui/StatsCard";
import { StatCardSkeleton } from "@/components/dashboard/ui/DashLoader";

// Messages are read in the dashboard and answered from the NSSEC Gmail inbox.
const STATUSES = ["", "new", "read", "archived"];

export default function ContactsPage() {
  const { contacts, stats, pagination, isLoading, filters, setFilters, fetchContacts, fetchStats, fetchContact, selected, updateContact, deleteContact, bulkAction } = useContactStore();
  const { user } = useAuthStore();
  const refreshSummary = useNotificationStore((s) => s.refreshSummary);
  const canDelete = ["superAdmin", "admin"].includes(user?.role);
  const canEdit = canDelete || user?.role === "editor";
  const selection = useSelection(`${filters.status}|${filters.search}|${filters.page}`);
  const [busy, setBusy] = useState(null);
  const searchTimer = useRef(null);
  const { openConfirm } = useUIStore();
  const [detail, setDetail] = useState(null);

  useEffect(() => { fetchContacts(); fetchStats(); }, []);

  // Debounced: one request after typing pauses, not one per keystroke.
  const handleSearch = (val) => {
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      const f = { ...useContactStore.getState().filters, search: val.trim(), page: 1 };
      setFilters(f); fetchContacts(f);
    }, 300);
  };
  const handleStatusFilter = (status) => {
    const f = { ...filters, status, page: 1 };
    setFilters(f); fetchContacts(f);
  };
  const handlePageChange = (page) => {
    const f = { ...filters, page };
    setFilters(f); fetchContacts(f);
  };
  const openDetail = async (id) => {
    await fetchContact(id);
    setDetail(id);
    // Opening marks it read on the server — update the list + sidebar badge.
    fetchContacts();
    refreshSummary();
  };
  const handleDelete = (id, name) => {
    openConfirm({ title: "Delete Contact", message: `Delete message from ${name}?`, danger: true, confirmLabel: "Delete", onConfirm: async () => { await deleteContact(id); setDetail(null); fetchStats(); refreshSummary(); } });
  };

  const runBulk = async (action) => {
    setBusy(action);
    const ok = await bulkAction(action, selection.selected);
    setBusy(null);
    if (ok) selection.clear();
  };
  const confirmBulkDelete = () => {
    const n = selection.selected.length;
    openConfirm({
      title: `Delete ${n} message${n === 1 ? "" : "s"}`,
      message: "They will be permanently removed, including any replies. This cannot be undone.",
      danger: true,
      confirmLabel: `Delete ${n}`,
      onConfirm: () => runBulk("delete"),
    });
  };

  const columns = [
    { header: "Name", render: (r) => <span className={`text-sm ${r.status === "new" ? "font-semibold text-gray-900" : "font-medium text-gray-700"}`}>{r.name}</span> },
    { header: "Email", render: (r) => <span className="text-xs text-gray-600">{r.email}</span> },
    { header: "Subject", render: (r) => <span className="text-xs text-gray-700 max-w-[180px] truncate block">{r.subject}</span> },
    { header: "Status", render: (r) => <Badge label={r.status} dot /> },
    { header: "Priority", render: (r) => <Badge label={r.priority} /> },
    { header: "Date", render: (r) => <span className="text-xs text-gray-400">{new Date(r.createdAt).toLocaleDateString()}</span> },
    { header: "", render: (r) => (
      <div className="flex gap-1">
        <button onClick={() => openDetail(r._id)} className="p-1.5 text-gray-400 hover:text-[#24c2c2] hover:bg-[#24c2c2]/10 rounded-lg transition-colors"><ChevronRight size={14} /></button>
        {canDelete && <button onClick={() => handleDelete(r._id, r.name)} title="Delete" className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button>}
      </div>
    )},
  ];

  const selectedContact = contacts.find((c) => c._id === detail) || selected;

  return (
    <div>
      <DashboardHeader title="Contact Messages" subtitle="Review and respond to enquiries" />
      <div className="p-6 space-y-6 max-w-[1400px]">

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {!stats ? Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />) : (
            <>
              <StatsCard icon={MessageSquare} label="Total" value={stats.total} color="teal" delay={0} />
              <StatsCard icon={MessageSquare} label="New" value={stats.new} color="amber" delay={0.05} />
              <StatsCard icon={MailOpen} label="Read" value={(stats.read || 0) + (stats.replied || 0)} color="green" delay={0.1} />
              <StatsCard icon={MessageSquare} label="Archived" value={stats.archived} color="blue" delay={0.15} />
            </>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[180px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="text" placeholder="Search messages…" onChange={(e) => handleSearch(e.target.value)} className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24c2c2]" />
            </div>
            <div className="flex gap-1">
              {STATUSES.map((s) => (
                <button key={s || "all"} onClick={() => handleStatusFilter(s)} className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors capitalize ${filters.status === s ? "bg-[#24c2c2] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                  {s || "All"}
                </button>
              ))}
            </div>
            <button onClick={() => fetchContacts()} className="p-2 text-gray-500 hover:bg-gray-100 rounded-xl ml-auto"><RefreshCw size={15} /></button>
          </div>
          <DataTable
            columns={columns}
            data={contacts}
            isLoading={isLoading}
            pagination={pagination}
            onPageChange={handlePageChange}
            emptyText={filters.search || filters.status ? "No messages match" : "Your inbox is clear"}
            emptyArt={filters.search ? "search" : "inbox"}
            emptyHint={filters.search || filters.status ? "Try another search or filter." : "Messages sent through the website contact form land here."}
            selectable={canEdit}
            selectedIds={selection.selected}
            onSelectionChange={selection.setSelected}
          />
        </div>

        <BulkActionBar
          count={selection.selected.length}
          noun="message"
          busy={busy}
          onClear={selection.clear}
          actions={[
            { key: "read", label: "Mark read", icon: MailOpen, onClick: () => runBulk("read") },
            { key: "new", label: "Mark unread", icon: Mail, onClick: () => runBulk("new") },
            { key: "archived", label: "Archive", icon: Archive, onClick: () => runBulk("archived") },
            { key: "delete", label: "Delete", icon: Trash2, variant: "danger", onClick: confirmBulkDelete, hidden: !canDelete },
          ]}
        />

        {/* Detail slide-over */}
        <AnimatePresence>
          {detail && selectedContact && (
            <div className="fixed inset-0 z-50 flex justify-end">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setDetail(null)} />
              <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 30, stiffness: 300 }} className="relative bg-white w-full max-w-lg shadow-2xl flex flex-col h-full z-10 overflow-hidden">
                {/* Read-only message view: replies are sent from the NSSEC Gmail inbox. */}
                <div className="px-6 pt-6 pb-5 border-b border-gray-100">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex gap-2 flex-wrap">
                      <Badge label={selectedContact.status} dot />
                      <Badge label={selectedContact.priority} />
                    </div>
                    <button onClick={() => setDetail(null)} aria-label="Close" className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 flex-shrink-0"><X size={16} /></button>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-gray-900 leading-snug">{selectedContact.subject}</h3>
                  <div className="mt-4 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#24c2c2]/15 text-[#0e4f6b] font-bold flex items-center justify-center shrink-0">
                      {selectedContact.name?.[0]?.toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-800 truncate">{selectedContact.name}</p>
                      <a href={`mailto:${selectedContact.email}`} className="inline-flex items-center gap-1 text-xs text-[#1a9999] hover:underline truncate">
                        <AtSign size={11} /> {selectedContact.email}
                      </a>
                    </div>
                    <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-gray-400 whitespace-nowrap">
                      <Clock size={11} /> {new Date(selectedContact.createdAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}
                    </span>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                  <p className="text-[15px] text-gray-700 leading-7 whitespace-pre-wrap break-words">{selectedContact.message}</p>
                  {(selectedContact.replies || []).length > 0 && (
                    <div className="pt-4 border-t border-gray-100 space-y-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Earlier replies</p>
                      {selectedContact.replies.map((r, i) => (
                        <div key={i} className="bg-[#24c2c2]/5 border border-[#24c2c2]/20 rounded-xl p-4">
                          <p className="text-sm text-gray-700 whitespace-pre-wrap">{r.message}</p>
                          <p className="text-xs text-gray-400 mt-2">{r.sentBy?.name || "Admin"} &bull; {new Date(r.sentAt).toLocaleString()}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/60 flex flex-wrap gap-2">
                  <button onClick={async () => { await updateContact(detail, { status: "new" }); fetchStats(); refreshSummary(); setDetail(null); }} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-xl hover:bg-gray-50">
                    <Mail size={13} /> Mark unread
                  </button>
                  {selectedContact.status !== "archived" && (
                    <button onClick={async () => { await updateContact(detail, { status: "archived" }); fetchStats(); setDetail(null); }} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-xl hover:bg-gray-50">
                      <Archive size={13} /> Archive
                    </button>
                  )}
                  {canDelete && (
                    <button onClick={() => handleDelete(detail, selectedContact.name)} className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-600 bg-white border border-red-200 rounded-xl hover:bg-red-50">
                      <Trash2 size={13} /> Delete
                    </button>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
