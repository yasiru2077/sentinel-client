import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Terminal, Bell, LogOut, Building2, Menu, X, Loader2 } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { useAuthStore } from '@/store/authStore';
import { useAppStore } from '@/store/appStore';
import { Avatar } from '@/components/ui/Avatar';
import { authApi } from '@/api/auth';
import { T } from '@/styles/tokens';

export function AppLayout() {
  const { user, clearAuth } = useAuthStore();
  const { activeProject, activeCompany } = useAppStore();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const confirmLogout = async () => {
    setLoggingOut(true);
    try {
      await authApi.logout().catch(() => {});
    } finally {
      clearAuth();
      window.location.href = '/login';
    }
  };

  // Build breadcrumb path
  const breadcrumb = [
    activeCompany?.companyName,
    activeProject?.projectName,
  ].filter(Boolean).join(' / ') || 'dashboard';

  return (
    <div
      style={{ background: T.bg, color: T.text, fontFamily: "'JetBrains Mono','Fira Code',ui-monospace,monospace" }}
      className="w-full h-screen flex flex-col text-[13px]"
    >
      {/* Top bar */}
      <div style={{ borderColor: T.border }} className="h-12 shrink-0 flex items-center justify-between px-4 border-b">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => setMobileMenuOpen(true)}
            style={{ color: T.faint }}
            className="md:hidden p-1 hover:text-white transition-colors mr-1"
          >
            <Menu size={18} />
          </button>
          <Terminal size={15} style={{ color: T.mint }} className="hidden sm:block" />
          <span style={{ color: T.muted }} className="truncate text-[12px]">
            <span style={{ color: T.mint }}>sentinel</span>@
            {activeCompany ? (
              <span style={{ color: T.amber }}>{activeCompany.companyName.toLowerCase().replace(/\s+/g, '-')}</span>
            ) : (
              <span style={{ color: T.faint }}>workspace</span>
            )}
            :~/
            <span style={{ color: T.text }}>{breadcrumb}</span>
            <span className="blink" style={{ color: T.mint }}>▌</span>
          </span>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          {/* Active company badge */}
          {activeCompany && (
            <div
              style={{ background: T.surface2, borderColor: T.border, color: T.faint }}
              className="hidden sm:flex items-center gap-1.5 border rounded px-2 py-1 text-[10px] cursor-pointer hover:border-[var(--faint)] transition-colors"
              onClick={() => navigate('/companies')}
              title="Switch company"
            >
              <Building2 size={11} style={{ color: T.amber }} />
              <span className="truncate max-w-[100px]">{activeCompany.companyName}</span>
            </div>
          )}

          {/* Notifications (static, can be extended) */}
          <div className="relative">
            <Bell size={15} style={{ color: T.muted }} className="cursor-pointer hover:text-white transition-colors" />
          </div>

          {/* User / Logout */}
          <div
            className="flex items-center gap-2 cursor-pointer group"
            onClick={() => setShowLogoutModal(true)}
            title={`Logout (${user?.email})`}
          >
            <Avatar username={user?.username} size={24} />
            <div className="hidden sm:flex flex-col">
              <span style={{ color: T.text }} className="text-[11px] leading-none">{user?.username}</span>
              <span style={{ color: T.faint }} className="text-[9px]">{user?.email}</span>
            </div>
            <LogOut
              size={13}
              style={{ color: T.faint }}
              className="group-hover:text-[var(--red)] transition-colors ml-1"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-1 min-h-0">
        <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
        <main
          className="flex-1 min-w-0 flex flex-col relative overflow-hidden"
          style={{ background: T.bg }}
        >
          <Outlet />
        </main>
      </div>

      {/* Logout Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowLogoutModal(false)}>
          <div style={{ background: '#000000aa' }} className="absolute inset-0" />
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: T.surface, borderColor: T.border }}
            className="relative w-full max-w-[320px] rounded-xl border shadow-2xl pop flex flex-col overflow-hidden"
          >
            <div style={{ borderColor: T.border }} className="flex items-center justify-between px-5 py-4 border-b">
              <div className="flex items-center gap-2">
                <div style={{ background: `${T.red}1a`, borderColor: `${T.red}44` }} className="p-1.5 rounded-md border">
                  <LogOut size={13} style={{ color: T.red }} />
                </div>
                <span className="font-semibold text-[14px]">Log out?</span>
              </div>
              <button onClick={() => setShowLogoutModal(false)} style={{ color: T.faint }} className="hover:text-white transition-colors">
                <X size={16} />
              </button>
            </div>
            
            <div className="p-5 text-[12px]" style={{ color: T.muted }}>
              Are you sure you want to end your current session? You will need to log in again to access your workspace.
            </div>

            <div style={{ borderColor: T.border }} className="border-t p-4 flex gap-2 shrink-0">
              <button
                onClick={() => setShowLogoutModal(false)}
                disabled={loggingOut}
                style={{ borderColor: T.border, color: T.muted }}
                className="flex-1 border rounded-lg px-4 py-2.5 text-[12px] hover:text-white transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmLogout}
                disabled={loggingOut}
                style={{ background: `${T.red}1a`, color: T.red, borderColor: `${T.red}55` }}
                className="flex-1 border rounded-lg px-4 py-2.5 text-[12px] font-semibold flex items-center justify-center gap-2 hover:bg-[rgba(242,114,108,0.15)] transition-colors disabled:opacity-50"
              >
                {loggingOut ? <Loader2 size={13} className="animate-spin" /> : 'Yes, log out'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
