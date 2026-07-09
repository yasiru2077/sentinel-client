import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  Folder, Plus, ArrowRight, X, Clock, Terminal,
  Users, ChevronRight,
} from 'lucide-react';
import { projectApi, projectMemberApi } from '@/api/project';
import { companyApi } from '@/api/company';
import { useAppStore } from '@/store/appStore';
import { useAuthStore } from '@/store/authStore';
import { getErrorMessage } from '@/lib/axios';
import type { ProjectResponse, CreateProjectRequest, ProjectMemberResponse } from '@/types';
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

export function ProjectsPage() {
  const navigate = useNavigate();
  const { activeCompany, setActiveProject } = useAppStore();
  const { user } = useAuthStore();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [membersMap, setMembersMap] = useState<Record<string, ProjectMemberResponse[]>>({});
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [cmd, setCmd] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateProjectRequest>();

  useEffect(() => {
    const load = async () => {
      if (!activeCompany) return;
      try {
        setLoading(true);
        const [data, companyMembers] = await Promise.all([
          projectApi.getByCompany(activeCompany.id),
          companyApi.getMembers(activeCompany.id)
        ]);

        if (user) {
          const myRole = companyMembers.find(m => m.userId === user.userId);
          setIsAdmin(myRole?.roleType === 'ADMIN');
        }

        setProjects(data);
        // Load members for each project in parallel
        const results = await Promise.allSettled(
          data.map(p => projectMemberApi.list(p.id))
        );
        const map: Record<string, ProjectMemberResponse[]> = {};
        data.forEach((p, idx) => {
          const r = results[idx];
          if (r.status === 'fulfilled') map[p.id] = r.value;
        });
        setMembersMap(map);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [activeCompany, user]);

  const onCreate = async (data: CreateProjectRequest) => {
    if (!activeCompany) return;
    try {
      const res = await projectApi.create(activeCompany.id, data);
      setProjects(prev => [res, ...prev]);
      setCreateOpen(false);
      reset();
      toast.success(`Project "${res.projectName}" created`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleCommand = (raw: string) => {
    const titleMatch = raw.match(/"([^"]+)"/);
    if (!titleMatch) {
      toast.error('Need a quoted title, e.g. "Sentinel UI"');
      return;
    }
    const descMatch = raw.match(/--desc="([^"]+)"/);
    onCreate({
      projectName: titleMatch[1],
      description: descMatch ? descMatch[1] : '',
    });
    setCmd('');
  };

  if (!activeCompany) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[400px] p-4">
        <div
          style={{ color: T.faint, borderColor: T.borderSoft }}
          className="text-[11px] text-center py-12 px-8 border border-dashed rounded max-w-sm"
        >
          <Terminal size={28} style={{ color: T.faint }} className="mx-auto mb-3 opacity-50" />
          $ err: no company selected.<br />
          <span style={{ color: T.muted }} className="text-[11px]">Switch company from the sidebar or companies page.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 w-full relative p-4 pb-20">
      {/* Header */}
      <div
        style={{ borderColor: T.border, background: T.surface }}
        className="px-4 py-3 border-b flex items-center justify-between shrink-0 mb-4 rounded-t-lg"
      >
        <div>
          <div className="text-[14px] font-semibold">{activeCompany.companyName} / Projects</div>
          <div style={{ color: T.faint }} className="text-[11px]"># repositories and boards</div>
        </div>
        {isAdmin && (
          <button
            onClick={() => setCreateOpen(true)}
            style={{ background: `${T.mint}1c`, color: T.mint, borderColor: `${T.mint}55` }}
            className="text-[10px] border rounded px-3 py-1.5 flex items-center gap-1 hover:bg-[rgba(110,231,183,0.15)] transition-colors"
          >
            <Plus size={12} /> new_project
          </button>
        )}
      </div>

      {/* Loading skeletons */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} style={{ background: T.surface2, borderColor: T.border }} className="rounded-md border p-4">
              <div className="skeleton h-4 w-2/3 mb-3" />
              <div className="skeleton h-3 w-full mb-2" />
              <div className="skeleton h-3 w-4/5 mb-4" />
              <div className="skeleton h-5 w-1/3" />
            </div>
          ))}
        </div>
      )}

      {/* Project Grid */}
      {!loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 overflow-y-auto scrollbar">
          {projects.map((p) => {
            const members = membersMap[p.id] || [];
            return (
              <div
                key={p.id}
                style={{ background: T.surface2, borderColor: T.border }}
                className="rounded-md border p-4 cursor-pointer hover:border-[var(--mint)] transition-colors group"
                onClick={() => {
                  setActiveProject(p);
                  navigate(`/projects/${p.id}/board`);
                }}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Folder size={16} style={{ color: T.mint }} />
                    <span className="font-semibold text-[13px] truncate">{p.projectName}</span>
                  </div>
                  <span style={{ color: T.faint }} className="text-[10px] shrink-0">#{p.id.slice(0, 6)}</span>
                </div>

                <div style={{ color: T.muted }} className="text-[11px] h-8 leading-snug mb-4 line-clamp-2">
                  {p.description || 'No description provided.'}
                </div>

                <div className="flex items-center justify-between mt-auto">
                  <div className="flex -space-x-1.5">
                    {members.slice(0, 4).map(m => (
                      <Avatar key={m.id} username={m.username} size={20} />
                    ))}
                    {members.length === 0 && (
                      <div style={{ color: T.faint }} className="text-[10px] flex items-center gap-1">
                        <Users size={10} /> {loading ? 'loading…' : '0 members'}
                      </div>
                    )}
                    {members.length > 4 && (
                      <div
                        style={{ background: T.border, color: T.muted, width: 20, height: 20, fontSize: 8 }}
                        className="rounded-md flex items-center justify-center font-bold"
                      >
                        +{members.length - 4}
                      </div>
                    )}
                  </div>
                  <div style={{ color: T.faint }} className="text-[10px] flex items-center gap-1">
                    <Clock size={10} /> {timeAgo(p.updatedAt)}
                    <ChevronRight size={10} className="group-hover:text-[var(--mint)] transition-colors ml-1" />
                  </div>
                </div>
              </div>
            );
          })}

          {projects.length === 0 && (
            <div
              style={{ color: T.faint, borderColor: T.borderSoft }}
              className="col-span-full text-[11px] text-center py-12 border border-dashed rounded mt-4"
            >
              -- no projects found in {activeCompany.companyName} --
            </div>
          )}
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
              <span style={{ color: T.faint }} className="text-[11px]">$ mkdir project/</span>
              <X size={15} style={{ color: T.muted }} className="cursor-pointer hover:text-white" onClick={() => setCreateOpen(false)} />
            </div>

            <form onSubmit={handleSubmit(onCreate)} className="flex flex-col gap-4">
              <div>
                <div style={{ color: T.faint }} className="text-[10px] mb-1"># project name</div>
                <div
                  style={{ background: T.surface2, border: `1px solid ${errors.projectName ? T.red : T.border}` }}
                  className="flex items-center rounded-md px-2.5 py-2"
                >
                  <Terminal size={14} style={{ color: T.faint }} className="shrink-0 mr-2" />
                  <input
                    {...register('projectName', { required: 'Project name is required' })}
                    autoFocus
                    placeholder="sentinel-ui"
                    style={{ color: T.text, caretColor: T.mint }}
                    className="flex-1 bg-transparent outline-none text-[12px] placeholder:text-[#4B5666]"
                  />
                </div>
                {errors.projectName && (
                  <div style={{ color: T.red }} className="text-[10px] mt-1">{errors.projectName.message}</div>
                )}
              </div>
              <div>
                <div style={{ color: T.faint }} className="text-[10px] mb-1"># description (optional)</div>
                <div
                  style={{ background: T.surface2, border: `1px solid ${T.border}` }}
                  className="flex items-center rounded-md px-2.5 py-2"
                >
                  <Terminal size={14} style={{ color: T.faint }} className="shrink-0 mr-2 opacity-0" />
                  <input
                    {...register('description')}
                    placeholder="Kanban core frontend"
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
              <span style={{ color: T.blue }}>--desc=</span>"optional description"
            </span>
          </div>
        ) : (
          <div style={{ color: T.faint }} className="text-[10px] mb-1.5">enter ↵ to create · strings must be in quotes</div>
        )}
        <div className="flex items-center gap-2">
          <span style={{ color: T.mint }}>$</span>
          <input
            value={cmd}
            onChange={(e) => setCmd(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && cmd.trim() && handleCommand(cmd)}
            placeholder='new project "Sentinel Web" --desc="React frontend"'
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
