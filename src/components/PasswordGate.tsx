import { useEffect, useRef, useState } from 'react';
import { CloudMoon, Eye, EyeOff, KeyRound, Lock, Moon, ShieldCheck, Sun, Waves } from 'lucide-react';
import { THEME_CYCLE, THEME_META, type ThemeMode } from '../utils/themeSchedule';
import { unlockVault } from '../utils/cryptoVault';

interface PasswordGateProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onUnlocked: () => void;
}

export function PasswordGate({ theme, onToggleTheme, onUnlocked }: PasswordGateProps) {
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = password.trim();
    if (!trimmed) {
      setErrorMsg('请输入访问密码。');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    const res = await unlockVault(trimmed, remember);
    setSubmitting(false);
    if (res.ok) {
      setPassword('');
      onUnlocked();
    } else {
      setErrorMsg(res.error || '访问密码不正确，请核对后重试。');
      inputRef.current?.select();
    }
  };

  return (
    <div className="gate-shell">
      <div className="gate-topbar">
        <div className="brand-link">
          <span className="brand-stamp" aria-hidden="true">
            AC
          </span>
          <span className="brand-copy">
            <span className="brand-title">多旋翼与双臂空中操作证明及文献题库</span>
            <span className="brand-sub">Aerial Control Study Studio</span>
          </span>
        </div>

        <button
          type="button"
          className="theme-cycle-btn"
          aria-label={`当前：${THEME_META[theme].label} · 点击切换至「${
            THEME_META[THEME_CYCLE[(THEME_CYCLE.indexOf(theme) + 1) % THEME_CYCLE.length]].short
          }」`}
          title={`当前：${THEME_META[theme].label} · 点击切换四套界面主题`}
          onClick={onToggleTheme}
        >
          {theme === 'suncoast' ? (
            <Waves size={16} aria-hidden="true" />
          ) : theme === 'suncoast-dark' ? (
            <CloudMoon size={16} aria-hidden="true" />
          ) : theme === 'light' ? (
            <Sun size={16} aria-hidden="true" />
          ) : (
            <Moon size={16} aria-hidden="true" />
          )}
          <span>{THEME_META[theme].short}</span>
        </button>
      </div>

      <main className="gate-stage">
        <section className="panel panel--framed gate-card" aria-labelledby="gate-title">
          <div className="gate-card__head">
            <span className="gate-lock-badge" aria-hidden="true">
              <Lock size={18} />
            </span>
            <div>
              <h1 id="gate-title" className="gate-card__title">
                输入访问密码解锁 38 份加密文献题库与原文高亮切片
              </h1>
              <p className="gate-card__desc">
                站内收录四篇空中操作与多旋翼控制主论文、七份经典开源教材讲义与二十七篇本地参考文献，全部 PDF 均经 AES-256-GCM 加密，验证通过后在浏览器本地内存中解密并绘制原文高亮切片。
              </p>
            </div>
          </div>

          <form className="gate-form" onSubmit={handleSubmit}>
            <div className="gate-field">
              <label className="gate-label" htmlFor="vault-password-input">
                工作台访问密码
              </label>
              <div className="gate-input-wrap">
                <input
                  ref={inputRef}
                  id="vault-password-input"
                  type={showPwd ? 'text' : 'password'}
                  className="gate-input mono"
                  autoComplete="current-password"
                  placeholder="请输入科研工作台统一访问密码"
                  value={password}
                  disabled={submitting}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                />
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={showPwd ? '隐藏密码' : '显示密码'}
                  onClick={() => setShowPwd((v) => !v)}
                >
                  {showPwd ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                </button>
              </div>
            </div>

            <label className="gate-remember">
              <input
                type="checkbox"
                checked={remember}
                disabled={submitting}
                onChange={(e) => setRemember(e.target.checked)}
              />
              <span>记住当前设备解锁状态，可随时在顶栏一键重新锁定</span>
            </label>

            {errorMsg && (
              <div className="gate-error" role="alert">
                {errorMsg}
              </div>
            )}

            <button type="submit" className="btn btn--primary gate-submit" disabled={submitting}>
              <KeyRound size={15} aria-hidden="true" />
              <span>{submitting ? '正在派生密钥并校验…' : '解锁进入证明与文献题库'}</span>
            </button>
          </form>

          <div className="gate-foot">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>采用 PBKDF2-SHA256 210,000 轮密钥派生与 AES-256-GCM 认证加密，公开仓库中不含任何明文 PDF。</span>
          </div>
        </section>
      </main>
    </div>
  );
}
