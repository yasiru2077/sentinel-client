import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  Terminal, Plus, FolderOpen, ArrowRight, X, ShieldCheck,
  Users, ChevronRight, Clock,
} from 'lucide-react';
import { companyApi } from '@/api/company';
import { useAppStore } from '@/store/appStore';
import { getErrorMessage } from '@/lib/axios';
import type { CompanyResponse, CreateCompanyRequest, RoleResponse } from '@/types';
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

export function CompaniesPage() {
  const navigate = useNavigate();
  const { activeCompany, setActiveCompany } = useAppStore();
  const [companies, setCompanies] = useState<CompanyResponse[]>([]);
  const [membersMap, setMembersMap] = useState<Record<string, RoleResponse[]>>({});
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [cmd, setCmd] = useState('');

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<CreateCompanyRequest>();

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await companyApi.getMyCompanies();
        setCompanies(data);
        // Load members for each company in parallel
        const results = await Promise.allSettled(
          data.map(c => companyApi.getMembers(c.id))
        );
        const map: Record<string, RoleResponse[]> = {};
        data.forEach((c, idx) => {
          const r = results[idx];
          if (r.status === 'fulfilled') map[c.id] = r.value;
        });
        setMembersMap(map);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const onCreate = async (data: CreateCompanyRequest) => {
    try {
      const payload = { ...data, jobPosition: data.jobPosition || 'Owner' };
      const res = await companyApi.create(payload);
      setCompanies(prev => [...prev, res]);
      setCreateOpen(false);
      reset();
      toast.success(`Company "${res.companyName}" created`);
      // Auto-select the new company
      setActiveCompany(res);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleCommand = (raw: string) => {
    const match = raw.match(/"([^"]+)"/);
    if (!match) {
      toast.error('Need a quoted name, e.g. "Acme Corp"');
      return;
    }
    onCreate({ companyName: match[1], jobPosition: 'Owner' });
    setCmd('');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 w-full relative p-4 pb-20">
      {/* Header */}
      <div
        style={{ background: T.surface, borderColor: T.border }}
        className="px-4 py-3 border-b flex items-center justify-between shrink-0 mb-4 rounded-t-lg"
      >
        <div>
          <div className="text-[14px] font-semibold">Companies</div>
          <div style={{ color: T.faint }} className="text-[11px]"># organizations you belong to</div>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          style={{ background: `${T.mint}1c`, color: T.mint, borderColor: `${T.mint}55` }}
          className="text-[10px] border rounded px-3 py-1.5 flex items-center gap-1 hover:bg-[rgba(110,231,183,0.15)] transition-colors"
        >
          <Plus size={12} /> new_company
        </button>
      </div>

      {/* Loading skeletons */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} style={{ background: T.surface2, borderColor: T.border }} className="rounded-md border p-4">
              <div className="skeleton h-4 w-2/3 mb-3" />
              <div className="skeleton h-3 w-full mb-2" />
              <div className="skeleton h-3 w-4/5" />
            </div>
          ))}
        </div>
      )}

      {/* Company Cards */}
      {!loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {companies.map((c) => {
            const members = membersMap[c.id] || [];
            const isActive = activeCompany?.id === c.id;
            return (
              <div
                key={c.id}
                style={{
                  background: isActive ? `${T.mint}09` : T.surface2,
                  borderColor: isActive ? `${T.mint}44` : T.border,
                }}
                className="rounded-md border p-4 cursor-pointer hover:border-[var(--faint)] transition-colors group"
                onClick={() => {
                  setActiveCompany(c);
                  toast.success(`Switched to ${c.companyName}`);
                  navigate('/projects');
                }}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <FolderOpen size={16} style={{ color: isActive ? T.mint : T.muted }} />
                    <span className="font-medium truncate">{c.companyName}</span>
                  </div>
                  <span style={{ color: T.faint }} className="text-[10px] shrink-0">#{c.id.slice(0, 6)}</span>
                </div>

                <div className="flex items-center gap-4 text-[11px] mb-3">
                  <div style={{ color: T.muted }} className="flex items-center gap-1">
                    <ShieldCheck size={12} style={{ color: T.amber }} />
                    {members.find(() => true)?.roleType || 'Member'}
                  </div>
                  <div style={{ color: T.faint }} className="flex items-center gap-1 ml-auto">
                    <Clock size={10} /> {timeAgo(c.createdAt)}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex -space-x-1.5">
                    {members.slice(0, 5).map(m => (
                      <Avatar key={m.id} username={m.username} size={20} />
                    ))}
                    {members.length > 5 && (
                      <div
                        style={{ background: T.border, color: T.muted, width: 20, height: 20, fontSize: 8 }}
                        className="rounded-md flex items-center justify-center font-bold"
                      >
                        +{members.length - 5}
                      </div>
                    )}
                    {members.length === 0 && (
                      <div style={{ color: T.faint }} className="text-[10px] flex items-center gap-1">
                        <Users size={10} /> loading…
                      </div>
                    )}
                  </div>
                  <div
                    style={{ color: isActive ? T.mint : T.faint }}
                    className="text-[10px] flex items-center gap-1 group-hover:text-white transition-colors"
                  >
                    {members.length} members <ChevronRight size={10} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {companies.length === 0 && !loading && (
        <div
          style={{ color: T.faint, borderColor: T.borderSoft }}
          className="text-[11px] text-center py-12 border border-dashed rounded mt-4"
        >
          -- no companies found --<br />
          <span style={{ color: T.muted }}>Create one or send a join request to join an existing one.</span>
        </div>
      )}

      {/* Create Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setCreateOpen(false)}>
          <div style={{ background: '#00000080' }} className="absolute inset-0" />
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: T.surface, borderColor: T.border }}
            className="relative w-full max-w-sm rounded-lg border p-4 flex flex-col gap-4 shadow-2xl pop"
          >
            <div className="flex items-center justify-between">
              <span style={{ color: T.faint }} className="text-[11px]">$ mkdir company/</span>
              <X size={15} style={{ color: T.muted }} className="cursor-pointer hover:text-white" onClick={() => setCreateOpen(false)} />
            </div>

            <form onSubmit={handleSubmit(onCreate)} className="flex flex-col gap-4">
              <div>
                <div style={{ color: T.faint }} className="text-[10px] mb-1"># company name</div>
                <div
                  style={{ background: T.surface2, border: `1px solid ${errors.companyName ? T.red : T.border}` }}
                  className="flex items-center rounded-md px-2.5 py-2"
                >
                  <Terminal size={14} style={{ color: T.faint }} className="shrink-0 mr-2" />
                  <input
                    {...register('companyName', { required: 'Company name is required' })}
                    autoFocus
                    placeholder="Acme Corp"
                    style={{ color: T.text, caretColor: T.mint }}
                    className="flex-1 bg-transparent outline-none text-[12px] placeholder:text-[#4B5666]"
                  />
                </div>
                {errors.companyName && (
                  <div style={{ color: T.red }} className="text-[10px] mt-1">{errors.companyName.message}</div>
                )}
              </div>
              <div>
                <div style={{ color: T.faint }} className="text-[10px] mb-1"># your role / job position</div>
                <div
                  style={{ background: T.surface2, border: `1px solid ${T.border}` }}
                  className="flex items-center rounded-md px-2.5 py-2"
                >
                  <Terminal size={14} style={{ color: T.faint }} className="shrink-0 mr-2 opacity-0" />
                  <input
                    {...register('jobPosition')}
                    placeholder="Owner (default)"
                    style={{ color: T.text, caretColor: T.mint }}
                    className="flex-1 bg-transparent outline-none text-[12px] placeholder:text-[#4B5666]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                style={{ background: `${T.mint}1c`, color: T.mint, borderColor: `${T.mint}55` }}
                className="border rounded-md py-2 text-[12px] flex items-center justify-center gap-2 disabled:opacity-60"
              >
                $ execute <ArrowRight size={13} />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Command Line */}
      <div
        style={{ borderColor: T.border, background: T.surface }}
        className="absolute bottom-4 left-4 right-4 rounded-lg border px-4 py-2.5 flex flex-col justify-center shadow-xl"
      >
        {cmd.length === 0 ? (
          <div className="flex gap-3 mb-1.5">
            <span style={{ color: T.faint }} className="text-[10px]">
              <span style={{ color: T.blue }}>hint:</span> type to create a company
            </span>
          </div>
        ) : (
          <div style={{ color: T.faint }} className="text-[10px] mb-1.5">enter ↵ to create · name must be in quotes</div>
        )}
        <div className="flex items-center gap-2">
          <span style={{ color: T.mint }}>$</span>
          <input
            value={cmd}
            onChange={(e) => setCmd(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && cmd.trim() && handleCommand(cmd)}
            placeholder='new company "Wayne Enterprises"'
            style={{ color: T.text, caretColor: T.mint }}
            className="flex-1 bg-transparent outline-none placeholder:text-[var(--faint)] text-[12px]"
          />
          {cmd.trim() && (
            <button
              onClick={() => handleCommand(cmd)}
              style={{ background: `${T.mint}1c`, color: T.mint, borderColor: `${T.mint}55` }}
              className="text-[10px] border rounded px-2 py-1 flex items-center gap-1"
            >
              run <ArrowRight size={11} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
