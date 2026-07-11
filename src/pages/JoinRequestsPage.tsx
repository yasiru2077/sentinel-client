import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  ShieldCheck, UserPlus, X, Check, Inbox,
  Clock, RefreshCw, Loader2,
} from 'lucide-react';
import { joinRequestApi } from '@/api/joinRequest';
import { useAppStore } from '@/store/appStore';
import { getErrorMessage } from '@/lib/axios';
import type { JoinRequestResponse } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { T } from '@/styles/tokens';

function timeAgo(dateStr: string) {
  if (!dateStr) return 'now';
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, { color: string; bg: string; border: string }> = {
    PENDING:  { color: T.amber, bg: `${T.amber}1a`, border: `${T.amber}44` },
    APPROVED: { color: T.mint,  bg: `${T.mint}1a`,  border: `${T.mint}44` },
    REJECTED: { color: T.red,   bg: `${T.red}1a`,   border: `${T.red}44`  },
  };
  const c = colors[status] || colors.PENDING;
  return (
    <span
      style={{ color: c.color, background: c.bg, borderColor: c.border }}
      className="text-[9px] border px-1.5 py-0.5 rounded font-semibold tracking-wide"
    >
      {status}
    </span>
  );
}

export function JoinRequestsPage() {
  const { activeCompany } = useAppStore();
  const [pending, setPending] = useState<JoinRequestResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [mode, setMode] = useState<'incoming' | 'outgoing'>('incoming');
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<{ companyName: string }>();

  const fetchRequests = async (silent = false) => {
    if (!activeCompany) return;
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const data = await joinRequestApi.getPending(activeCompany.id);
      setPending(data);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (mode !== 'incoming') return;
    let cancelled = false;
    const load = async () => {
      if (!activeCompany) return;
      setLoading(true);
      try {
        const data = await joinRequestApi.getPending(activeCompany.id);
        if (!cancelled) setPending(data);
      } catch (e) {
        if (!cancelled) toast.error(getErrorMessage(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [activeCompany, mode]);

  const onSubmitRequest = async (data: { companyName: string }) => {
    try {
      await joinRequestApi.create(data);
      toast.success('Join request sent successfully');
      reset();
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  const handleApprove = async (reqId: string, roleType: 'ADMIN' | 'MEMBER') => {
    setProcessingIds(prev => new Set(prev).add(reqId));
    try {
      await joinRequestApi.approve(reqId, { roleType });
      setPending(prev => prev.filter(r => r.id !== reqId));
      toast.success(`Request approved as ${roleType}`);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setProcessingIds(prev => { const s = new Set(prev); s.delete(reqId); return s; });
    }
  };

  const handleReject = async (reqId: string) => {
    setProcessingIds(prev => new Set(prev).add(reqId));
    try {
      await joinRequestApi.reject(reqId);
      setPending(prev => prev.filter(r => r.id !== reqId));
      toast.success('Request rejected');
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setProcessingIds(prev => { const s = new Set(prev); s.delete(reqId); return s; });
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 w-full p-4">
      {/* Header */}
      <div
        style={{ borderColor: T.border, background: T.surface }}
        className="px-4 py-3 border-b flex items-center justify-between shrink-0 mb-4 rounded-t-lg"
      >
        <div>
          <div className="text-[14px] font-semibold">{activeCompany?.companyName || 'Workspace'} / Access</div>
          <div style={{ color: T.faint }} className="text-[11px]"># manage team members and join requests</div>
        </div>
        <div className="flex items-center gap-2">
          {mode === 'incoming' && activeCompany && (
            <button
              onClick={() => fetchRequests(true)}
              style={{ color: T.faint }}
              className="hover:text-white transition-colors"
              title="Refresh"
            >
              <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
            </button>
          )}
          <div
            className="flex items-center gap-1 rounded-md p-0.5"
            style={{ background: T.surface2, border: `1px solid ${T.border}` }}
          >
            <button
              onClick={() => setMode('incoming')}
              style={{
                background: mode === 'incoming' ? `${T.mint}1c` : 'transparent',
                color: mode === 'incoming' ? T.mint : T.muted,
              }}
              className="flex-1 text-[11px] rounded px-3 py-1.5 transition-colors"
            >
              incoming
            </button>
            <button
              onClick={() => setMode('outgoing')}
              style={{
                background: mode === 'outgoing' ? `${T.mint}1c` : 'transparent',
                color: mode === 'outgoing' ? T.mint : T.muted,
              }}
              className="flex-1 text-[11px] rounded px-3 py-1.5 transition-colors"
            >
              send request
            </button>
          </div>
        </div>
      </div>

      {/* Incoming Requests */}
      {mode === 'incoming' && (
        <div className="flex flex-col gap-3 max-w-3xl w-full mx-auto">
          {!activeCompany ? (
            <div
              style={{ color: T.faint, borderColor: T.borderSoft }}
              className="text-[11px] text-center py-12 border border-dashed rounded"
            >
              $ err: no company selected.<br />
              <span style={{ color: T.muted }}>Please select a company from the sidebar.</span>
            </div>
          ) : loading ? (
            <div className="flex flex-col gap-3">
              {[1, 2].map(i => (
                <div key={i} style={{ background: T.surface2, borderColor: T.border }} className="rounded-md border p-4">
                  <div className="skeleton h-4 w-1/3 mb-2" />
                  <div className="skeleton h-3 w-1/2" />
                </div>
              ))}
            </div>
          ) : pending.length === 0 ? (
            <div
              style={{ color: T.faint, borderColor: T.borderSoft }}
              className="text-[11px] text-center py-12 border border-dashed rounded flex flex-col items-center gap-2"
            >
              <Inbox size={20} />
              -- queue is empty --
            </div>
          ) : (
            pending.map((req) => {
              const isProcessing = processingIds.has(req.id);
              return (
                <div
                  key={req.id}
                  style={{ background: T.surface2, borderColor: T.border }}
                  className="rounded-md border p-4 flex items-center justify-between gap-3 flex-wrap"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar username={req.username} size={36} />
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold flex items-center gap-2 flex-wrap">
                        {req.username}
                        <StatusBadge status={req.status} />
                      </div>
                      <div style={{ color: T.faint }} className="text-[11px] flex items-center gap-1">
                        <Clock size={10} /> requested {timeAgo(req.createdAt)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {isProcessing ? (
                      <Loader2 size={16} style={{ color: T.muted }} className="animate-spin" />
                    ) : (
                      <>
                        <button
                          onClick={() => handleApprove(req.id, 'MEMBER')}
                          style={{ color: T.mint, borderColor: T.border }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] border hover:bg-[rgba(110,231,183,0.08)] transition-colors"
                        >
                          <Check size={12} /> member
                        </button>
                        <button
                          onClick={() => handleApprove(req.id, 'ADMIN')}
                          style={{ color: T.blue, borderColor: T.border }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] border hover:bg-[rgba(122,166,247,0.08)] transition-colors"
                        >
                          <ShieldCheck size={12} /> admin
                        </button>
                        <button
                          onClick={() => handleReject(req.id)}
                          style={{ color: T.red, borderColor: T.border }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] border hover:bg-[rgba(242,114,108,0.08)] transition-colors"
                        >
                          <X size={12} /> reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Outgoing / Send Request */}
      {mode === 'outgoing' && (
        <div className="max-w-md mx-auto mt-6 w-full">
          <div
            style={{ background: T.surface, borderColor: T.border }}
            className="rounded-lg border p-6 flex flex-col gap-5 shadow-xl"
          >
            <div className="flex items-center gap-2">
              <UserPlus size={16} style={{ color: T.mint }} />
              <span className="font-semibold text-[14px]">Join an Organization</span>
            </div>
            <div style={{ color: T.faint }} className="text-[11px] leading-relaxed">
              Enter the exact name of the organization you want to join.
            </div>

            <form onSubmit={handleSubmit(onSubmitRequest)} className="flex flex-col gap-3">
              <div>
                <div style={{ color: T.faint }} className="text-[10px] mb-1"># company name</div>
                <div
                  style={{
                    background: T.surface2,
                    border: `1px solid ${errors.companyName ? T.red : T.border}`,
                  }}
                  className="flex items-center rounded-md px-2.5 py-2 focus-within:border-[var(--faint)]"
                >
                  <input
                    {...register('companyName', {
                      required: 'Company name is required',
                      minLength: { value: 3, message: 'Must be at least 3 characters' }
                    })}
                    placeholder="e.g. Acme Corp"
                    style={{ color: T.text, caretColor: T.mint }}
                    className="flex-1 bg-transparent outline-none text-[12px] placeholder:text-[#4B5666]"
                  />
                </div>
                {errors.companyName && (
                  <div style={{ color: T.red }} className="text-[10px] mt-1">{errors.companyName.message}</div>
                )}
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                style={{ background: `${T.mint}1c`, color: T.mint, borderColor: `${T.mint}55` }}
                className="border rounded-md py-2 text-[12px] flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isSubmitting ? (
                  <><Loader2 size={12} className="animate-spin" /> sending…</>
                ) : (
                  '$ send_request'
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
