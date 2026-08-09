import React, { useMemo } from 'react';
import {
  Disc, Library, Search, GraduationCap, Play, Music, Heart,
  ListMusic, Clock, TrendingUp, Sparkles, ArrowRight, RotateCcw,
  Music2, Layers,
} from 'lucide-react';
import { Song, Playlist, View } from '../types';
import { useI18n } from '../context/I18nContext';

interface DashboardProps {
  songs: Song[];
  playlists: Playlist[];
  likedSongIds: Set<string>;
  onNavigate: (view: View) => void;
  onPlaySong: (song: Song, list?: Song[]) => void;
  currentSong: Song | null;
  isPlaying: boolean;
  onReusePrompt: (song: Song) => void;
}

type Lang = 'en' | 'zh' | 'ja' | 'ko';

const copy: Record<Lang, Record<string, string>> = {
  en: {
    welcomeBack: 'Welcome back',
    welcomeSub: 'Your personal AI music studio. Create, explore and share.',
    startCreate: 'Start Creating',
    totalSongs: 'Total Songs',
    todaySongs: 'Created Today',
    likedSongs: 'Liked Songs',
    playlists: 'Playlists',
    trend: 'Creation Trend',
    trendSub: 'Songs generated in the last 14 days',
    styleDist: 'Style Distribution',
    styleSub: 'Top styles across your library',
    recent: 'Recently Created',
    quickStart: 'Quick Start',
    noSongs: 'No songs yet — create your first track!',
    noStyle: 'No style tags yet',
    noSongsSub: 'Describe your idea and let ACE-Step compose it for you.',
    songs: 'songs',
    styles: 'styles',
    reuse: 'Reuse',
    generating: 'Generating now',
    viewAll: 'View All',
    last7: 'Last 7 days',
  },
  zh: {
    welcomeBack: '欢迎回来',
    welcomeSub: '你的个人 AI 音乐工作室 · 创作、探索、分享',
    startCreate: '开始创作',
    totalSongs: '歌曲总数',
    todaySongs: '今日创作',
    likedSongs: '收藏歌曲',
    playlists: '播放列表',
    trend: '创作趋势',
    trendSub: '最近 14 天的歌曲生成量',
    styleDist: '风格分布',
    styleSub: '曲库中的主流风格',
    recent: '最近创作',
    quickStart: '快捷入口',
    noSongs: '还没有歌曲 —— 创作你的第一首吧！',
    noStyle: '暂无风格数据',
    noSongsSub: '描述你的灵感，让 ACE-Step 为你谱曲。',
    songs: '首',
    styles: '种',
    reuse: '复用',
    generating: '生成中',
    viewAll: '查看全部',
    last7: '最近 7 天',
  },
  ja: {
    welcomeBack: 'おかえりなさい',
    welcomeSub: 'あなたの AI ミュージックスタジオ。作成、探索、共有。',
    startCreate: '作成を始める',
    totalSongs: '総曲数',
    todaySongs: '今日の作成',
    likedSongs: 'お気に入り',
    playlists: 'プレイリスト',
    trend: '作成トレンド',
    trendSub: '直近14日間の生成量',
    styleDist: 'スタイル分布',
    styleSub: 'ライブラリの主要スタイル',
    recent: '最近の作成',
    quickStart: 'クイックスタート',
    noSongs: 'まだ曲がありません — 最初の1曲を作成しましょう！',
    noStyle: 'スタイルデータがありません',
    noSongsSub: 'アイデアを入力するだけで ACE-Step が作曲します。',
    songs: '曲',
    styles: '種',
    reuse: '再利用',
    generating: '生成中',
    viewAll: 'すべて見る',
    last7: '直近7日',
  },
  ko: {
    welcomeBack: '다시 오셨네요',
    welcomeSub: '나만의 AI 뮤직 스튜디오 · 만들고, 탐색하고, 공유하세요',
    startCreate: '만들기 시작',
    totalSongs: '전체 곡',
    todaySongs: '오늘 만든 곡',
    likedSongs: '좋아요',
    playlists: '플레이리스트',
    trend: '제작 추세',
    trendSub: '최근 14일간 생성량',
    styleDist: '스타일 분포',
    styleSub: '라이브러리의 주요 스타일',
    recent: '최근 제작',
    quickStart: '바로가기',
    noSongs: '아직 곡이 없습니다 — 첫 곡을 만들어보세요!',
    noStyle: '스타일 데이터가 없습니다',
    noSongsSub: '아이디어를 입력하면 ACE-Step이 작곡합니다.',
    songs: '곡',
    styles: '종',
    reuse: '재사용',
    generating: '생성 중',
    viewAll: '전체 보기',
    last7: '최근 7일',
  },
};

function toDate(v: any): Date {
  if (v instanceof Date) return v;
  if (!v) return new Date(0);
  const d = new Date(v);
  return isNaN(d.getTime()) ? new Date(0) : d;
}

function fmtDate(d: Date, lang: Lang): string {
  try {
    return d.toLocaleDateString(lang === 'zh' ? 'zh-CN' : lang === 'ja' ? 'ja-JP' : lang === 'ko' ? 'ko-KR' : 'en-US', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return `${d.getMonth() + 1}/${d.getDate()}`;
  }
}

function parseDuration(song: Song): number {
  // duration 形如 "3:45" / "3分45秒" / 秒数
  if (!song.duration) return 0;
  const m = String(song.duration).match(/(\d+):(\d{1,2})/);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  const n = Number(song.duration);
  return isNaN(n) ? 0 : n;
}

export const Dashboard: React.FC<DashboardProps> = ({
  songs, playlists, likedSongIds, onNavigate,
  onPlaySong, currentSong, isPlaying, onReusePrompt,
}) => {
  const { language } = useI18n();
  const lang: Lang = (language as Lang) || 'zh';
  const t = copy[lang];

  const doneSongs = useMemo(() => songs.filter((s) => !s.isGenerating), [songs]);
  const generatingSongs = useMemo(() => songs.filter((s) => s.isGenerating), [songs]);
  const sorted = useMemo(
    () => [...doneSongs].sort((a, b) => toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime()),
    [doneSongs],
  );

  const todayCount = useMemo(() => {
    const now = new Date();
    return sorted.filter((s) => {
      const d = toDate(s.createdAt);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    }).length;
  }, [sorted]);

  // 最近 14 天趋势
  const trend = useMemo(() => {
    const days: { label: string; count: number; full: Date }[] = [];
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      days.push({ label: fmtDate(d, lang), count: 0, full: d });
    }
    for (const s of sorted) {
      const d = toDate(s.createdAt);
      const idx = days.findIndex(
        (x) => x.full.getFullYear() === d.getFullYear() && x.full.getMonth() === d.getMonth() && x.full.getDate() === d.getDate(),
      );
      if (idx >= 0) days[idx].count++;
    }
    return days;
  }, [sorted, lang]);

  const maxTrend = Math.max(1, ...trend.map((d) => d.count));

  // 风格分布
  const styleDist = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of doneSongs) {
      // tags 可能是数组、字符串或 null（兼容真实数据库格式）
      let raw: string;
      const tags = s.tags as unknown;
      if (Array.isArray(tags)) {
        raw = (tags as string[]).filter(Boolean).join(', ');
      } else if (typeof tags === 'string' && tags.trim()) {
        raw = tags;
      } else {
        raw = s.style || '';
      }
      const parts = raw.split(/[,，、/|;；]/).map((p) => p.trim().toLowerCase()).filter((p) => p && p.length <= 20);
      for (const p of parts) map.set(p, (map.get(p) || 0) + 1);
    }
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({ name, count }));
  }, [doneSongs]);

  const maxStyle = Math.max(1, ...styleDist.map((s) => s.count));

  const totalDuration = useMemo(
    () => doneSongs.reduce((acc, s) => acc + parseDuration(s), 0),
    [doneSongs],
  );

  const recent = sorted.slice(0, 8);

  const stats = [
    { label: t.totalSongs, value: doneSongs.length, icon: Music, color: 'from-pink-500/60 to-rose-500/40', delay: '0s' },
    { label: t.todaySongs, value: todayCount, icon: TrendingUp, color: 'from-violet-500/60 to-purple-500/40', delay: '0.06s' },
    { label: t.likedSongs, value: likedSongIds.size, icon: Heart, color: 'from-fuchsia-500/60 to-pink-500/40', delay: '0.12s' },
    { label: t.playlists, value: playlists.length, icon: ListMusic, color: 'from-cyan-500/60 to-sky-500/40', delay: '0.18s' },
  ];

  const quick = [
    { view: 'create' as View, label: t.startCreate, sub: t.songs, icon: Disc, color: 'from-pink-500 to-purple-600' },
    { view: 'library' as View, label: t.totalSongs, sub: `${doneSongs.length} ${t.songs}`, icon: Library, color: 'from-violet-500 to-indigo-600' },
    { view: 'search' as View, label: t.styleDist, sub: `${styleDist.length} ${t.styles}`, icon: Search, color: 'from-fuchsia-500 to-pink-600' },
    { view: 'training' as View, label: t.generating, sub: `${generatingSongs.length} ${t.songs}`, icon: GraduationCap, color: 'from-cyan-500 to-sky-600' },
  ];

  const barColors = [
    'linear-gradient(90deg,#f472b6,#a78bfa)',
    'linear-gradient(90deg,#a78bfa,#22d3ee)',
    'linear-gradient(90deg,#22d3ee,#f472b6)',
    'linear-gradient(90deg,#f472b6,#22d3ee)',
    'linear-gradient(90deg,#c084fc,#f472b6)',
    'linear-gradient(90deg,#38bdf8,#a78bfa)',
  ];

  return (
    <div className="flex-1 bg-white dark:bg-black overflow-y-auto custom-scrollbar">
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-6 lg:py-8 pb-32">
        {/* 欢迎横幅 */}
        <div className="relative overflow-hidden rounded-3xl gradient-flow shadow-[0_10px_40px_rgba(139,92,246,0.35)] p-6 md:p-10 mb-6 view-enter">
          <div className="absolute inset-0 bg-black/25" />
          <div className="relative flex flex-col md:flex-row md:items-center gap-6">
            <div className="flex-1">
              <div className="flex items-center gap-2 text-white/80 text-sm font-medium mb-2">
                <Sparkles size={16} className="text-yellow-300" />
                ACE-Step 1.5
              </div>
              <h1 className="text-2xl md:text-4xl font-extrabold text-white tracking-tight drop-shadow-lg">
                {t.welcomeBack} 👋
              </h1>
              <p className="text-white/85 mt-2 text-sm md:text-base max-w-lg">{t.welcomeSub}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              {generatingSongs.length > 0 && (
                <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 text-white text-sm font-semibold">
                  <span className="flex gap-[3px] items-end h-4">
                    {[0, 1, 2].map((i) => (
                      <span key={i} className="w-[3px] bg-white rounded-full music-bar-anim" style={{ animationDelay: `${i * 0.15}s` }} />
                    ))}
                  </span>
                  {t.generating} · {generatingSongs.length}
                </div>
              )}
              <button
                onClick={() => onNavigate('create')}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-white text-zinc-900 font-bold hover:scale-105 hover:shadow-[0_0_30px_rgba(255,255,255,0.4)] transition-all tap-highlight-none"
              >
                {t.startCreate}
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* 统计卡片 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {stats.map((s, i) => (
            <div
              key={s.label}
              className="relative overflow-hidden rounded-2xl bg-white dark:bg-suno-card border border-zinc-200 dark:border-white/5 p-4 md:p-5 glow-card pop-in"
              style={{ animationDelay: s.delay }}
            >
              <div className={`absolute -right-4 -top-4 w-20 h-20 rounded-full bg-gradient-to-br ${s.color} blur-2xl opacity-60`} />
              <div className="relative flex items-start justify-between">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-medium">{s.label}</div>
                  <div className="text-2xl md:text-3xl font-extrabold mt-1 dark:text-white">{s.value}</div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500/20 to-purple-500/20 border border-white/10 flex items-center justify-center dark:text-pink-300">
                  <s.icon size={20} />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
          {/* 创作趋势 */}
          <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-suno-card border border-zinc-200 dark:border-white/5 p-5 glow-card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-sm dark:text-white flex items-center gap-2">
                  <TrendingUp size={16} className="text-pink-400" />
                  {t.trend}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{t.trendSub}</p>
              </div>
              <span className="text-[11px] px-2.5 py-1 rounded-full bg-pink-500/10 text-pink-400 font-semibold">{t.last7} · {trend.slice(-7).reduce((a, b) => a + b.count, 0)}</span>
            </div>
            <div className="flex items-end gap-[3px] h-36 md:h-40">
              {trend.map((d, i) => {
                const h = Math.max(4, (d.count / maxTrend) * 100);
                const isToday = i === trend.length - 1;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                    <div className="relative w-full flex justify-center">
                      <div
                        className={`w-full max-w-[34px] rounded-t-lg transition-all duration-500 group-hover:opacity-80 ${
                          isToday ? 'bg-gradient-to-t from-pink-500 to-purple-400 glow-pulse' : 'bg-gradient-to-t from-violet-500/70 to-pink-400/70'
                        }`}
                        style={{ height: `${h}%` }}
                        title={`${d.label}: ${d.count}`}
                      />
                    </div>
                    <span className={`text-[9px] md:text-[10px] ${isToday ? 'text-pink-400 font-bold' : 'text-zinc-500 dark:text-zinc-500'} hidden sm:block`}>
                      {d.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 风格分布 */}
          <div className="rounded-2xl bg-white dark:bg-suno-card border border-zinc-200 dark:border-white/5 p-5 glow-card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-sm dark:text-white flex items-center gap-2">
                  <Layers size={16} className="text-violet-400" />
                  {t.styleDist}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{t.styleSub}</p>
              </div>
            </div>
            {styleDist.length === 0 ? (
              <div className="h-40 flex flex-col items-center justify-center text-center text-zinc-400 text-xs gap-2">
                <Music2 size={28} className="opacity-40" />
                {t.noStyle}
              </div>
            ) : (
              <div className="space-y-3">
                {styleDist.map((s, i) => (
                  <div key={s.name} className="flex items-center gap-3">
                    <span className="w-20 truncate text-xs text-zinc-600 dark:text-zinc-300">{s.name}</span>
                    <div className="flex-1 h-2 rounded-full bg-zinc-100 dark:bg-white/5 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${(s.count / maxStyle) * 100}%`, background: barColors[i % barColors.length] }}
                      />
                    </div>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400 w-7 text-right font-semibold">{s.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 最近创作 + 快捷入口 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-suno-card border border-zinc-200 dark:border-white/5 p-5 glow-card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-sm dark:text-white flex items-center gap-2">
                  <Clock size={16} className="text-cyan-400" />
                  {t.recent}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{doneSongs.length} {t.songs}</p>
              </div>
              <button
                onClick={() => onNavigate('library')}
                className="text-xs font-semibold text-pink-500 hover:text-pink-400 flex items-center gap-1 transition-colors"
              >
                {t.viewAll}
                <ArrowRight size={14} />
              </button>
            </div>

            {recent.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center gap-2">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-pink-500/20 to-purple-500/20 border border-white/10 flex items-center justify-center">
                  <Music size={26} className="text-pink-400" />
                </div>
                <div className="text-sm font-semibold dark:text-white mt-2">{t.noSongs}</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">{t.noSongsSub}</div>
                <button
                  onClick={() => onNavigate('create')}
                  className="mt-4 inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 text-white text-sm font-bold hover:scale-105 hover:shadow-[0_0_24px_rgba(236,72,153,0.5)] transition-all tap-highlight-none"
                >
                  <Sparkles size={15} />
                  {t.startCreate}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {recent.map((song, i) => {
                  const isCurrent = currentSong?.id === song.id;
                  return (
                    <div
                      key={song.id}
                      className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all group cursor-pointer tap-highlight-none ${
                        isCurrent
                          ? 'border-pink-500/40 bg-pink-500/5'
                          : 'border-transparent hover:border-white/10 hover:bg-white/40 dark:hover:bg-white/5'
                      }`}
                      onClick={() => onPlaySong(song, recent)}
                    >
                      <button
                        className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-all tap-highlight-none"
                        style={{
                          background: isCurrent && isPlaying
                            ? 'linear-gradient(135deg,#ec4899,#8b5cf6)'
                            : 'linear-gradient(135deg,rgba(236,72,153,0.25),rgba(139,92,246,0.25))',
                        }}
                      >
                        {isCurrent && isPlaying ? (
                          <span className="flex gap-[2px] items-end h-3.5">
                            {[0, 1, 2].map((b) => (
                              <span key={b} className="w-[3px] bg-white rounded-full music-bar-anim" style={{ animationDelay: `${b * 0.15}s` }} />
                            ))}
                          </span>
                        ) : (
                          <Play size={15} className="text-white ml-0.5" />
                        )}
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold dark:text-white truncate">{song.title || 'Untitled'}</div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                          {song.style || 'AI Generated'}
                        </div>
                      </div>
                      <span className="hidden md:block text-[11px] text-zinc-500 dark:text-zinc-500 flex-shrink-0">
                        {fmtDate(toDate(song.createdAt), lang)}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onReusePrompt(song);
                        }}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-pink-400 hover:bg-pink-500/10 transition-all flex-shrink-0 tap-highlight-none"
                        title={t.reuse}
                      >
                        <RotateCcw size={15} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 快捷入口 */}
          <div className="rounded-2xl bg-white dark:bg-suno-card border border-zinc-200 dark:border-white/5 p-5 glow-card">
            <h3 className="font-bold text-sm dark:text-white flex items-center gap-2 mb-4">
              <Sparkles size={16} className="text-yellow-400" />
              {t.quickStart}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {quick.map((q) => (
                <button
                  key={q.view}
                  onClick={() => onNavigate(q.view)}
                  className={`relative overflow-hidden rounded-2xl p-4 text-left bg-gradient-to-br ${q.color} hover:scale-[1.03] hover:shadow-[0_8px_30px_rgba(139,92,246,0.35)] transition-all tap-highlight-none group`}
                >
                  <q.icon size={20} className="text-white/90" />
                  <div className="text-sm font-bold text-white mt-3 leading-tight">{q.label}</div>
                  <div className="text-[11px] text-white/75 mt-0.5">{q.sub}</div>
                  <ArrowRight size={14} className="absolute right-3 bottom-3 text-white/40 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </button>
              ))}
            </div>
            {totalDuration > 0 && (
              <div className="mt-4 p-3 rounded-xl bg-white/40 dark:bg-white/5 border border-zinc-200 dark:border-white/5">
                <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                  <Music2 size={14} className="text-pink-400" />
                  {Math.floor(totalDuration / 60)}h {Math.floor(totalDuration % 60)}m · {doneSongs.length} {t.songs}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
