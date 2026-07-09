import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import {
  Terminal, Mail, Lock, User, Briefcase, Check, X,
  Eye, EyeOff, ArrowRight, Loader2, ShieldCheck,
} from "lucide-react";
import { authApi } from '@/api/auth';
import { useAuthStore } from '@/store/authStore';
import { getErrorMessage } from '@/lib/axios';
import type { LoginRequest, RegisterRequest } from '@/types';
import { T } from '@/styles/tokens';

const BOOT_LINES = [
  { t: "$ ./sentinel start --env=production", c: T.muted },
  { t: ":: Spring Boot :: (v4.0.6)", c: T.faint },
  { t: "Starting SentinelApplication using Java 21.0.11", c: T.faint },
  { t: "HikariPool-1 — connection established (db:5432)", c: T.blue },
  { t: "Flyway — validated 12 migrations, schema up to date", c: T.blue },
  { t: "Tomcat initialized with port 8080 (http)", c: T.faint },
  { t: "Loaded 8 JPA repositories in 41ms", c: T.faint },
  { t: "Started SentinelApplication in 2.114s", c: T.mint },
  { t: "sentinel is watching acme-corp/sentinel-platform ●", c: T.mint },
];

function BootLog() {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= BOOT_LINES.length) return;
    const t = setTimeout(() => setN((v) => v + 1), n === 0 ? 300 : 260);
    return () => clearTimeout(t);
  }, [n]);
  return (
    <div className="flex flex-col gap-1.5">
      {BOOT_LINES.slice(0, n).map((l, i) => (
        <div key={i} style={{ color: l.c }} className="text-[11px] leading-relaxed">
          {l.t}
        </div>
      ))}
      {n < BOOT_LINES.length && (
        <span style={{ color: T.mint }} className="blink text-[11px]">▌</span>
      )}
    </div>
  );
}

function Field({ icon: Icon, error, children }: { icon: React.ElementType; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <div
        style={{
          background: T.surface2,
          borderColor: error ? `${T.red}77` : T.border
        }}
        className="flex items-center gap-2 border rounded-md px-2.5 py-2 focus-within:border-[--f]"
      >
        <Icon size={14} style={{ color: error ? T.red : T.faint }} className="shrink-0" />
        {children}
      </div>
      {error && (
        <div style={{ color: T.red }} className="text-[10px] mt-1 flex items-center gap-1">
          <X size={10} /> {error}
        </div>
      )}
    </div>
  );
}

const inputStyle = { color: T.text, caretColor: T.mint };
const inputCls = "flex-1 bg-transparent outline-none text-[12px] placeholder:text-[#4B5666]";

export function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [mode, setMode] = useState<"login" | "register">(
    location.pathname === "/register" ? "register" : "login"
  );
  const [showPw, setShowPw] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");

  const { register: regLogin, handleSubmit: handleLogin, formState: { errors: errLogin } } = useForm<LoginRequest>();
  const { register: regSignup, handleSubmit: handleSignup, watch: watchSignup, formState: { errors: errSignup } } = useForm<RegisterRequest>();

  // eslint-disable-next-line react-hooks/incompatible-library
  const watchPassword = watchSignup("password", "");
  const checks = {
    len: watchPassword.length >= 8,
    upper: /[A-Z]/.test(watchPassword),
    lower: /[a-z]/.test(watchPassword),
    num: /\d/.test(watchPassword),
    special: /[@$!%*?&]/.test(watchPassword),
  };

  useEffect(() => {
    setMode(location.pathname === "/register" ? "register" : "login");
    setStatus("idle");
  }, [location.pathname]);

  const onLogin = async (data: LoginRequest) => {
    try {
      setStatus("loading");
      const res = await authApi.login(data);
      setStatus("done");
      setTimeout(() => {
        setAuth(res);
        window.location.href = "/dashboard";
      }, 600);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setStatus("idle");
    }
  };

  const onRegister = async (data: RegisterRequest) => {
    try {
      setStatus("loading");
      const res = await authApi.register(data);
      setStatus("done");
      setTimeout(() => {
        setAuth(res);
        toast.success("Account created! Welcome to Sentinel.");
        window.location.href = "/dashboard";
      }, 600);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setStatus("idle");
    }
  };

  return (
    <div
      style={{ background: T.bg, color: T.text, fontFamily: "'JetBrains Mono','Fira Code',ui-monospace,monospace" }}
      className="w-full min-h-[720px] h-screen flex items-center justify-center p-4 text-[13px]"
    >
      <div
        style={{ borderColor: T.border, background: T.surface }}
        className="w-full max-w-3xl rounded-xl border overflow-hidden grid md:grid-cols-2 pop shadow-2xl"
      >
        {/* left: boot log / brand */}
        <div style={{ background: T.bg, borderColor: T.border }} className="hidden md:flex flex-col justify-between p-6 border-r">
          <div>
            <div className="flex items-center gap-2 mb-8">
              <Terminal size={16} style={{ color: T.mint }} />
              <span className="font-semibold tracking-wide">sentinel</span>
            </div>
            <BootLog />
          </div>
          <div style={{ color: T.faint }} className="text-[10px] leading-relaxed">
            acme-corp · project management, watched closely
          </div>
        </div>

        {/* right: form */}
        <div className="p-6 flex flex-col gap-5">
          <div>
            <div style={{ color: T.faint }} className="text-[11px] mb-1">$ auth</div>
            <div className="flex items-center gap-1 rounded-md p-0.5" style={{ background: T.surface2, border: `1px solid ${T.border}` }}>
              <button
                type="button"
                onClick={() => navigate("/login")}
                style={{
                  background: mode === "login" ? `${T.mint}1c` : "transparent",
                  color: mode === "login" ? T.mint : T.muted,
                }}
                className="flex-1 text-[11px] rounded px-3 py-1.5 transition-colors"
              >
                login
              </button>
              <button
                type="button"
                onClick={() => navigate("/register")}
                style={{
                  background: mode === "register" ? `${T.mint}1c` : "transparent",
                  color: mode === "register" ? T.mint : T.muted,
                }}
                className="flex-1 text-[11px] rounded px-3 py-1.5 transition-colors"
              >
                register
              </button>
            </div>
          </div>

          {status === "done" ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 py-10">
              <ShieldCheck size={28} style={{ color: T.mint }} />
              <div style={{ color: T.mint }} className="text-[12px]">
                ✓ {mode === "login" ? "session established" : "account created"}
              </div>
              <div style={{ color: T.faint }} className="text-[10px]">redirecting…</div>
            </div>
          ) : mode === "login" ? (
            <form onSubmit={handleLogin(onLogin)} className="flex flex-col gap-3">
              <Field icon={Mail} error={errLogin.email?.message}>
                <input
                  type="email"
                  style={inputStyle}
                  className={inputCls}
                  placeholder="you@acme-corp.com"
                  {...regLogin("email", { required: "email is required" })}
                />
              </Field>
              <Field icon={Lock} error={errLogin.password?.message}>
                <input
                  type={showPw ? "text" : "password"}
                  style={inputStyle}
                  className={inputCls}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  {...regLogin("password", { required: "password is required" })}
                />
                {showPw ? (
                  <EyeOff size={13} style={{ color: T.faint }} className="cursor-pointer" onClick={() => setShowPw(false)} />
                ) : (
                  <Eye size={13} style={{ color: T.faint }} className="cursor-pointer" onClick={() => setShowPw(true)} />
                )}
              </Field>

              <button
                type="submit"
                disabled={status === "loading"}
                style={{ background: `${T.mint}1c`, color: T.mint, borderColor: `${T.mint}55` }}
                className="mt-1 border rounded-md py-2 text-[12px] flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {status === "loading" ? (
                  <><Loader2 size={13} className="animate-spin" /> authenticating…</>
                ) : (
                  <>$ authenticate <ArrowRight size={13} /></>
                )}
              </button>

              <div style={{ color: T.faint }} className="text-[10px] text-center mt-1">
                no account? <span style={{ color: T.blue }} className="cursor-pointer" onClick={() => navigate("/register")}>$ auth register</span>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSignup(onRegister)} className="flex flex-col gap-3">
              <Field icon={User} error={errSignup.username?.message}>
                <input
                  style={inputStyle}
                  className={inputCls}
                  placeholder="username"
                  {...regSignup("username", { required: "username is required", minLength: { value: 3, message: "min 3 characters" } })}
                />
              </Field>
              <Field icon={Mail} error={errSignup.email?.message}>
                <input
                  type="email"
                  style={inputStyle}
                  className={inputCls}
                  placeholder="you@acme-corp.com"
                  {...regSignup("email", { required: "email is required" })}
                />
              </Field>
              <Field icon={Briefcase} error={errSignup.jobTitle?.message}>
                <input
                  style={inputStyle}
                  className={inputCls}
                  placeholder="job title, e.g. Backend Engineer"
                  {...regSignup("jobTitle", { required: "job title is required" })}
                />
              </Field>
              <Field icon={Lock} error={errSignup.password?.message}>
                <input
                  type={showPw ? "text" : "password"}
                  style={inputStyle}
                  className={inputCls}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  {...regSignup("password", { 
                    required: "password is required",
                    minLength: { value: 8, message: "min 8 characters" }
                  })}
                />
                {showPw ? (
                  <EyeOff size={13} style={{ color: T.faint }} className="cursor-pointer" onClick={() => setShowPw(false)} />
                ) : (
                  <Eye size={13} style={{ color: T.faint }} className="cursor-pointer" onClick={() => setShowPw(true)} />
                )}
              </Field>

              <div className="grid grid-cols-2 gap-x-3 gap-y-1 -mt-1">
                {[
                  ["len", "8+ characters"],
                  ["upper", "uppercase letter"],
                  ["lower", "lowercase letter"],
                  ["num", "number"],
                  ["special", "special char @$!%*?&"],
                ].map(([k, label]) => {
                  const pass = checks[k as keyof typeof checks];
                  return (
                    <div key={k} className="flex items-center gap-1.5 text-[10px]" style={{ color: pass ? T.mint : T.faint }}>
                      {pass ? <Check size={11} /> : <X size={11} />} {label}
                    </div>
                  );
                })}
              </div>

              <button
                type="submit"
                disabled={status === "loading"}
                style={{ background: `${T.mint}1c`, color: T.mint, borderColor: `${T.mint}55` }}
                className="mt-1 border rounded-md py-2 text-[12px] flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {status === "loading" ? (
                  <><Loader2 size={13} className="animate-spin" /> creating account…</>
                ) : (
                  <>$ create_account <ArrowRight size={13} /></>
                )}
              </button>

              <div style={{ color: T.faint }} className="text-[10px] text-center mt-1">
                already registered? <span style={{ color: T.blue }} className="cursor-pointer" onClick={() => navigate("/login")}>$ auth login</span>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
