import React, { useState, useRef } from 'react';
import { BookOpen, Phone, MessageSquare, ShieldCheck } from 'lucide-react';

export interface BooksleUser {
  nickname: string;
  avatar: string;
  phone?: string;
  provider: 'phone' | 'wechat';
}

interface Props {
  onLogin: (user: BooksleUser) => void;
}

export default function LoginScreen({ onLogin }: Props) {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState<'phone' | 'wechat' | null>(null);
  const [error, setError] = useState('');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const sendCode = () => {
    setError('');
    if (!/^1\d{10}$/.test(phone)) {
      setError('请输入有效的 11 位手机号');
      return;
    }
    setCodeSent(true);
    setCountdown(60);
    timerRef.current = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };

  const loginWithPhone = () => {
    setError('');
    if (!/^1\d{10}$/.test(phone)) {
      setError('请输入有效的 11 位手机号');
      return;
    }
    if (code.length !== 6) {
      setError('请输入 6 位验证码（模拟码：123456）');
      return;
    }
    setLoading('phone');
    setTimeout(() => {
      onLogin({
        nickname: `书友 ${phone.slice(-4)}`,
        avatar: phone.slice(-1),
        phone,
        provider: 'phone'
      });
    }, 600);
  };

  const loginWithWechat = () => {
    setError('');
    setLoading('wechat');
    setTimeout(() => {
      onLogin({
        nickname: '微信书友',
        avatar: '微',
        provider: 'wechat'
      });
    }, 800);
  };

  return (
    <div className="min-h-screen w-full max-w-md mx-auto flex flex-col bg-background text-on-surface px-6 py-10 relative overflow-hidden">
      {/* Decorative glow */}
      <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -left-20 w-72 h-72 rounded-full bg-amber-500/5 blur-3xl pointer-events-none" />

      {/* Brand */}
      <div className="flex flex-col items-center mt-12 mb-10 relative">
        <div className="w-16 h-16 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center shadow-inner mb-4">
          <BookOpen className="w-8 h-8" />
        </div>
        <h1 className="font-serif text-3xl font-bold text-primary tracking-tight">Booksle</h1>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-secondary mt-1.5">书屿 · 个人图书馆</p>
        <p className="text-[11px] text-on-surface-variant/60 mt-4 leading-relaxed text-center max-w-xs">
          登录后开启你的私人馆藏，为每一本书寻找归宿。
        </p>
      </div>

      {/* Login card */}
      <div className="bg-surface-container-low/70 backdrop-blur rounded-3xl p-6 border border-outline-variant/20 shadow-[0_8px_32px_rgba(0,0,0,0.4)] space-y-5 relative">
        {/* Phone */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-on-surface-variant/80 flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-secondary" />
            手机号登录
          </label>
          <div className="flex gap-2">
            <input
              type="tel"
              inputMode="numeric"
              maxLength={11}
              placeholder="请输入 11 位手机号"
              className="flex-grow px-4 py-3 bg-surface-container-lowest border border-outline-variant/40 rounded-xl focus:outline-none focus:border-secondary text-sm placeholder:text-outline/60"
              value={phone}
              onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
            />
            <button
              type="button"
              onClick={sendCode}
              disabled={countdown > 0}
              className="px-3 py-3 rounded-xl text-xs font-bold whitespace-nowrap transition-all active:scale-95 disabled:opacity-50 bg-secondary/10 text-secondary border border-secondary/20 hover:bg-secondary/20"
            >
              {countdown > 0 ? `${countdown}s` : '获取验证码'}
            </button>
          </div>

          <div className="relative">
            <MessageSquare className="absolute left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-outline" />
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="6 位验证码（模拟码 123456）"
              className="w-full pl-10 pr-4 py-3 bg-surface-container-lowest border border-outline-variant/40 rounded-xl focus:outline-none focus:border-secondary text-sm placeholder:text-outline/60 tracking-widest"
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
            />
          </div>

          <button
            type="button"
            onClick={loginWithPhone}
            disabled={loading !== null}
            className="w-full py-3.5 rounded-xl bg-primary-container text-on-primary-container border border-primary-container font-bold text-sm transition-all hover:shadow-md active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading === 'phone' ? '登录中…' : '登录 / 注册'}
          </button>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3 py-1">
          <div className="flex-grow h-px bg-outline-variant/40" />
          <span className="text-[10px] text-outline/70 font-semibold tracking-wider">或</span>
          <div className="flex-grow h-px bg-outline-variant/40" />
        </div>

        {/* WeChat */}
        <button
          type="button"
          onClick={loginWithWechat}
          disabled={loading !== null}
          className="w-full py-3.5 rounded-xl bg-[#07c160] text-white font-bold text-sm transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2 shadow-md"
        >
          <WeChatIcon className="w-5 h-5" />
          {loading === 'wechat' ? '正在唤起微信…' : '微信一键登录'}
        </button>

        {error && (
          <p className="text-xs text-error font-medium text-center">{error}</p>
        )}
      </div>

      {/* Agreement */}
      <p className="text-[10px] text-outline/70 leading-relaxed text-center mt-6 px-4 flex items-start justify-center gap-1.5">
        <ShieldCheck className="w-3 h-3 mt-0.5 flex-shrink-0 text-secondary/60" />
        <span>
          登录即表示同意《书屿用户协议》与《隐私政策》。本应用为模拟登录演示，验证码为 123456，不会发送真实短信。
        </span>
      </p>
    </div>
  );
}

function WeChatIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8.691 2C4.768 2 1.6 4.59 1.6 7.79c0 1.84 1.05 3.47 2.7 4.55l-.62 1.86 2.18-1.1c.78.15 1.43.31 2.21.31.2 0 .39-.01.58-.03-.12-.42-.19-.86-.19-1.32 0-2.75 2.4-4.98 5.36-4.98.2 0 .39.01.58.03-.49-2.83-3.4-5.11-7.7-5.11zm-2.2 3.36c.43 0 .78.35.78.78 0 .43-.35.78-.78.78-.43 0-.78-.35-.78-.78 0-.43.35-.78.78-.78zm4.4 0c.43 0 .78.35.78.78 0 .43-.35.78-.78.78-.43 0-.78-.35-.78-.78 0-.43.35-.78.78-.78zm3.93 3.92c-2.7 0-4.89 1.86-4.89 4.16 0 2.3 2.19 4.16 4.89 4.16.62 0 1.24-.15 1.86-.31l1.74.93-.47-1.55c1.24-.93 2.07-2.17 2.07-3.56 0-2.3-2.19-3.86-5.2-3.86zm-1.55 1.86c.31 0 .62.31.62.62 0 .31-.31.62-.62.62-.31 0-.62-.31-.62-.62 0-.31.31-.62.62-.62zm3.1 0c.31 0 .62.31.62.62 0 .31-.31.62-.62.62-.31 0-.62-.31-.62-.62 0-.31.31-.62.62-.62z"/>
    </svg>
  );
}
