import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronRight, ChevronDown, Users, Inbox,
  Folder, FolderOpen, Terminal, LayoutDashboard, X,
} from 'lucide-react';
import { useAppStore } from '@/store/appStore';
import { companyApi } from '@/api/company';
import { getErrorMessage } from '@/lib/axios';
import type { RoleResponse } from '@/types';
import toast from 'react-hot-toast';
import { T } from '@/styles/tokens';

function MemberAvatar({ username, color }: { username: string; color: string }) {
  const initials = username.slice(0, 2).toUpperCase();
  return (
    <div
      style={{
        width: 20,
        height: 20,
        borderRadius: 5,
        background: `${color}22`,
        border: `1px solid ${color}55`,
        color,
        fontSize: 8,
        fontWeight: 700,
      }}
      className="flex items-center justify-center shrink-0"
    >
      {initials}
    </div>
  );
}

const MEMBER_COLORS = [T.mint, T.blue, T.violet, T.amber, T.red, T.muted];

export function Sidebar({ mobileOpen = false, onClose }: { mobileOpen?: boolean; onClose?: () => void }) {
  const navigate = useNavigate();
  const { activeCompany, activeProject } = useAppStore();
  const [treeOpen, setTreeOpen] = useState(true);
  const [members, setMembers] = useState<RoleResponse[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!activeCompany) {
        setMembers([]);
        return;
      }
      try {
        const data = await companyApi.getMembers(activeCompany.id);
        if (!cancelled) setMembers(data);
      } catch (e) {
        if (!cancelled) toast.error(getErrorMessage(e));
      }
    };
    load();
    return () => { cancelled = true; };
  }, [activeCompany]);

  return (
    <>
      {/* Mobile overlay backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={onClose}
        />
      )}
      <div
        style={{ borderColor: T.border, background: T.bg }}
        className={`
          w-60 shrink-0 border-r p-3 flex flex-col gap-4 scrollbar overflow-y-auto
          ${mobileOpen ? 'fixed inset-y-0 left-0 z-50 shadow-2xl' : 'hidden md:flex relative'}
        `}
      >
        {/* Mobile close button */}
        {mobileOpen && (
          <button
            onClick={onClose}
            style={{ color: T.faint }}
            className="absolute top-3 right-3 p-1 md:hidden hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        )}

      {/* Projects tree */}
      <div>
        <div
          onClick={() => setTreeOpen(!treeOpen)}
          style={{ color: T.faint }}
          className="flex items-center gap-1 text-[10px] tracking-widest cursor-pointer select-none mb-1"
        >
          {treeOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
          PROJECTS
        </div>
        {treeOpen && (
          <div className="pl-1 flex flex-col gap-0.5">
            {activeCompany ? (
              <div style={{ color: T.muted }} className="text-[11px] flex items-center gap-1 py-0.5">
                <FolderOpen size={13} style={{ color: T.faint }} /> {activeCompany.companyName}
              </div>
            ) : (
              <div
                style={{ color: T.faint, borderColor: T.borderSoft }}
                className="text-[10px] italic py-1 px-2 border border-dashed rounded mt-0.5 cursor-pointer hover:border-[var(--faint)] transition-colors"
                onClick={() => { navigate('/companies'); onClose?.(); }}
              >
                no company selected
              </div>
            )}

            {activeCompany && (
              <NavLink
                to="/projects"
                className={({ isActive }) =>
                  `ml-3 pl-2 border-l text-[11px] flex items-center gap-1.5 py-1 ${
                    isActive || activeProject ? 'rounded-r' : ''
                  }`
                }
                style={({ isActive }) => ({
                  color: isActive || activeProject ? T.text : T.faint,
                  background: isActive || activeProject ? T.surface2 : 'transparent',
                  borderColor: isActive || activeProject ? T.mint : T.borderSoft,
                })}
                onClick={onClose}
              >
                {activeProject ? (
                  <>
                    <span style={{ color: T.mint }}>▸</span>
                    <span className="truncate">{activeProject.projectName}</span>
                  </>
                ) : (
                  <>
                    <Folder size={12} /> view all projects
                  </>
                )}
              </NavLink>
            )}
          </div>
        )}
      </div>

      {/* Workspace nav */}
      <div>
        <div style={{ color: T.faint }} className="text-[10px] tracking-widest mb-1">WORKSPACE</div>
        <div className="flex flex-col gap-0.5">
          <NavLink
            to="/dashboard"
            style={({ isActive }) => ({ color: isActive ? T.text : T.muted })}
            className="flex items-center gap-2 text-[11px] py-1 cursor-pointer hover:text-white transition-colors"
            onClick={onClose}
          >
            <LayoutDashboard size={13} /> dashboard
          </NavLink>
          <NavLink
            to="/companies"
            style={({ isActive }) => ({ color: isActive ? T.text : T.muted })}
            className="flex items-center gap-2 text-[11px] py-1 cursor-pointer hover:text-white transition-colors"
            onClick={onClose}
          >
            <Terminal size={13} /> switch_company
          </NavLink>
          <NavLink
            to="/join-requests"
            style={({ isActive }) => ({ color: isActive ? T.text : T.muted })}
            className="flex items-center gap-2 text-[11px] py-1 cursor-pointer hover:text-white transition-colors"
            onClick={onClose}
          >
            <Inbox size={13} /> join_requests
          </NavLink>
        </div>
      </div>

      {/* Team members from API */}
      <div className="mt-auto">
        <div style={{ color: T.faint }} className="text-[10px] tracking-widest mb-1.5 flex items-center gap-1">
          <Users size={10} /> TEAM
          {activeCompany && (
            <span style={{ color: T.borderSoft }} className="ml-auto">{members.length}</span>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          {!activeCompany ? (
            <div style={{ color: T.faint }} className="text-[10px] italic">select a company</div>
          ) : members.length === 0 ? (
            <div style={{ color: T.faint }} className="text-[10px] italic">loading members…</div>
          ) : (
            members.slice(0, 6).map((m, idx) => (
              <div key={m.id} className="flex items-center gap-2">
                <MemberAvatar username={m.username} color={MEMBER_COLORS[idx % MEMBER_COLORS.length]} />
                <div className="min-w-0">
                  <div style={{ color: T.muted }} className="text-[11px] truncate">{m.username}</div>
                  <div style={{ color: T.faint }} className="text-[9px] truncate">{m.roleType}</div>
                </div>
              </div>
            ))
          )}
          {members.length > 6 && (
            <div style={{ color: T.faint }} className="text-[10px]">+{members.length - 6} more</div>
          )}
        </div>
      </div>
    </div>
    </>
  );
}
