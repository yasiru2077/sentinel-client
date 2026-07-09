import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useAppStore } from '@/store/appStore';
import { companyApi } from '@/api/company';
import { projectApi } from '@/api/project';
import { getErrorMessage } from '@/lib/axios';
import {
  Terminal, FolderOpen, Folder, Activity,
  Users, Clock, ArrowRight, Building2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import type { CompanyResponse, ProjectResponse } from '@/types';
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

function SkeletonCard() {
  return (
    <div style={{ background: T.surface2, borderColor: T.border }} className="rounded-md border p-4">
      <div className="skeleton h-3 w-2/3 mb-3" />
      <div className="skeleton h-2 w-full mb-2" />
      <div className="skeleton h-2 w-4/5" />
    </div>
  );
}

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { activeCompany, setActiveCompany, setActiveProject } = useAppStore();
  const [companies, setCompanies] = useState<CompanyResponse[]>([]);
  const [recentProjects, setRecentProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  // Live clock
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        setLoading(true);
        const cos = await companyApi.getMyCompanies();
        setCompanies(cos);

        // Load projects from active company or first company
        const targetCompany = activeCompany || cos[0];
        if (targetCompany) {
          if (!activeCompany) setActiveCompany(targetCompany);
          const ps = await projectApi.getByCompany(targetCompany.id);
          setRecentProjects(ps.slice(0, 4));
        }
      } catch (e) {
        toast.error(getErrorMessage(e));
      } finally {
        setLoading(false);
      }
    };
    init();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const greeting = () => {
    const h = now.getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 w-full p-4 overflow-y-auto scrollbar fade-in">
      {/* Header */}
      <div
        style={{ background: T.surface, borderColor: T.border }}
        className="rounded-lg border p-5 mb-4"
      >
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <div style={{ color: T.faint }} className="text-[10px] mb-1">$ whoami</div>
            <div className="text-[18px] font-semibold">
              {greeting()},{' '}
              <span style={{ color: T.mint }}>{user?.username}</span>
              <span className="blink" style={{ color: T.mint }}>▌</span>
            </div>
            <div style={{ color: T.muted }} className="text-[12px] mt-1">{user?.email}</div>
          </div>
          <div
            style={{ background: T.surface2, borderColor: T.border }}
            className="border rounded-md p-3 text-right shrink-0"
          >
            <div style={{ color: T.faint }} className="text-[10px] mb-0.5">$ date</div>
            <div style={{ color: T.mint }} className="text-[14px] font-semibold tabular-nums" suppressHydrationWarning>
              {now.toLocaleTimeString()}
            </div>
            <div style={{ color: T.muted }} className="text-[10px]">
              {now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        {[
          { icon: Building2, label: 'companies', value: loading ? '—' : String(companies.length), color: T.blue },
          { icon: Folder, label: 'projects', value: loading ? '—' : String(recentProjects.length), color: T.mint },
          { icon: Users, label: 'workspace', value: activeCompany?.companyName?.slice(0, 10) || 'none', color: T.amber },
          { icon: Activity, label: 'status', value: 'active', color: T.violet },
        ].map(({ icon: Icon, label, value, color }) => (
          <div
            key={label}
            style={{ background: T.surface2, borderColor: T.border }}
            className="border rounded-md p-3 flex flex-col gap-1"
          >
            <div className="flex items-center gap-1.5">
              <Icon size={12} style={{ color }} />
              <span style={{ color: T.faint }} className="text-[10px]">{label}</span>
            </div>
            <div style={{ color: T.text }} className="text-[15px] font-semibold truncate">{value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Companies */}
        <div style={{ background: T.surface, borderColor: T.border }} className="border rounded-lg overflow-hidden">
          <div style={{ borderColor: T.border }} className="px-4 py-3 border-b flex items-center gap-2">
            <FolderOpen size={13} style={{ color: T.mint }} />
            <span className="text-[12px] font-semibold">Your Companies</span>
            <span style={{ color: T.faint }} className="text-[10px] ml-auto">{companies.length} total</span>
          </div>
          <div className="p-3 flex flex-col gap-2">
            {loading
              ? [1, 2, 3].map(i => <SkeletonCard key={i} />)
              : companies.length === 0
              ? (
                <div style={{ color: T.faint, borderColor: T.borderSoft }} className="text-[11px] text-center py-8 border border-dashed rounded">
                  -- no companies yet --
                </div>
              )
              : companies.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setActiveCompany(c);
                    navigate('/companies');
                  }}
                  style={{
                    background: activeCompany?.id === c.id ? `${T.mint}11` : T.surface2,
                    borderColor: activeCompany?.id === c.id ? `${T.mint}44` : T.border,
                  }}
                  className="border rounded-md p-3 text-left flex items-center justify-between hover:border-[var(--faint)] transition-colors w-full"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FolderOpen size={14} style={{ color: activeCompany?.id === c.id ? T.mint : T.muted }} />
                    <span className="text-[12px] font-medium truncate">{c.companyName}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span style={{ color: T.faint }} className="text-[10px]">
                      <Clock size={9} className="inline mr-0.5" />{timeAgo(c.createdAt)}
                    </span>
                    <ArrowRight size={12} style={{ color: T.faint }} />
                  </div>
                </button>
              ))
            }
          </div>
        </div>

        {/* Recent Projects */}
        <div style={{ background: T.surface, borderColor: T.border }} className="border rounded-lg overflow-hidden">
          <div style={{ borderColor: T.border }} className="px-4 py-3 border-b flex items-center gap-2">
            <Folder size={13} style={{ color: T.blue }} />
            <span className="text-[12px] font-semibold">
              {activeCompany ? `${activeCompany.companyName} / Projects` : 'Recent Projects'}
            </span>
            <span style={{ color: T.faint }} className="text-[10px] ml-auto">{recentProjects.length} loaded</span>
          </div>
          <div className="p-3 flex flex-col gap-2">
            {loading
              ? [1, 2, 3].map(i => <SkeletonCard key={i} />)
              : !activeCompany
              ? (
                <div style={{ color: T.faint, borderColor: T.borderSoft }} className="text-[11px] text-center py-8 border border-dashed rounded">
                  -- select a company to view projects --
                </div>
              )
              : recentProjects.length === 0
              ? (
                <div style={{ color: T.faint, borderColor: T.borderSoft }} className="text-[11px] text-center py-8 border border-dashed rounded">
                  -- no projects yet --
                </div>
              )
              : recentProjects.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setActiveProject(p);
                    navigate(`/projects/${p.id}/board`);
                  }}
                  style={{ background: T.surface2, borderColor: T.border }}
                  className="border rounded-md p-3 text-left hover:border-[var(--mint)] transition-colors group w-full"
                >
                  <div className="flex items-start justify-between mb-1">
                    <span className="text-[12px] font-semibold group-hover:text-[var(--mint)] transition-colors">{p.projectName}</span>
                    <span style={{ color: T.faint }} className="text-[10px] shrink-0">#{p.id.slice(0, 6)}</span>
                  </div>
                  <div style={{ color: T.muted }} className="text-[11px] truncate mb-1.5">
                    {p.description || 'No description'}
                  </div>
                  <div style={{ color: T.faint }} className="text-[10px] flex items-center gap-1">
                    <Clock size={9} />{timeAgo(p.updatedAt)}
                  </div>
                </button>
              ))
            }
          </div>
        </div>
      </div>

      {/* Terminal info panel */}
      <div style={{ background: T.surface, borderColor: T.border }} className="border rounded-lg mt-4 overflow-hidden">
        <div style={{ borderColor: T.border }} className="px-4 py-2 border-b flex items-center gap-2">
          <Terminal size={12} style={{ color: T.mint }} />
          <span style={{ color: T.faint }} className="text-[10px]">system info</span>
        </div>
        <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-[11px]">
          <div>
            <div style={{ color: T.faint }} className="text-[10px] mb-1">$ env</div>
            <div style={{ color: T.muted }}>user: <span style={{ color: T.mint }}>{user?.username}</span></div>
            <div style={{ color: T.muted }}>id: <span style={{ color: T.blue }}>{user?.userId?.slice(0, 12)}...</span></div>
          </div>
          <div>
            <div style={{ color: T.faint }} className="text-[10px] mb-1">$ workspace</div>
            <div style={{ color: T.muted }}>company: <span style={{ color: T.amber }}>{activeCompany?.companyName || 'none'}</span></div>
            <div style={{ color: T.muted }}>projects: <span style={{ color: T.amber }}>{recentProjects.length}</span></div>
          </div>
          <div>
            <div style={{ color: T.faint }} className="text-[10px] mb-1">$ uptime</div>
            <div style={{ color: T.muted }}>session: <span style={{ color: T.violet }}>active</span></div>
            <div style={{ color: T.muted }}>api: <span style={{ color: T.mint }}>connected</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
