import React, { useMemo, useState } from 'react';
import {
  ChevronDown, Play, Pause, SkipBack, SkipForward, Heart, RotateCcw,
  ListMusic, Sparkles, X, Music2,
} from 'lucide-react';
import { Song } from '../types';
import { AlbumCover } from './AlbumCover';
import { useI18n } from '../context/I18nContext';
import { useAuth } from '../context/AuthContext';
import { songsApi } from '../services/api';

interface NowPlayingProps {
  song: Song | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onClose: () => void;
  isLiked: boolean;
  onToggleLike: () => void;
  onReusePrompt: (song: Song) => void;
  queue: Song[];
  queueIndex: number;
  onPlayAt: (index: number) => void;
  onPlaySimilar: (song: Song, list: Song[]) => void;
  onSongUpdate?: (song: Song) => void;
}

type Lang = 'en' | 'zh' | 'ja' | 'ko';

const copy: Record<Lang, Record<string, string>> = {
  en: {
    nowPlaying: 'Now Playing', queue: 'Up Next', similar: 'Similar Songs',
    lyrics: 'Lyrics', noLyrics: 'No lyrics for this track',
    reuse: 'Reuse', close: 'Close',
  },
  zh: {
    nowPlaying: '正在播放', queue: '播放队列', similar: '相似歌曲推荐',
    lyrics: '歌词', noLyrics: '这首歌暂无歌词',
    reuse: '复用', close: '关闭',
  },
  ja: {
    nowPlaying: '再生中', queue: '再生キュー', similar: '似ている曲',
    lyrics: '歌詞', noLyrics: 'この曲には歌詞がありません',
    reuse: '再利用', close: '閉じる',
  },
  ko: {
    nowPlaying: '재생 중', queue: '재생 대기열', similar: '비슷한 노래',
    lyrics: '가사', noLyrics: '이 곡에는 가사가 없습니다',
    reuse: '재사용', close: '닫기',
  },
};

// 歌词段落标签 → 多语言显示
const sectionTagNames: Record<string, Record<Lang, string>> = {
  Verse: { en: 'Verse', zh: '主歌', ja: 'Aメロ', ko: '벌스' },
  'Pre-Chorus': { en: 'Pre-Chorus', zh: '导歌', ja: 'Bメロ', ko: '프리코러스' },
  Chorus: { en: 'Chorus', zh: '副歌', ja: 'サビ', ko: '후렴' },
  Bridge: { en: 'Bridge', zh: '桥段', ja: 'ブリッジ', ko: '브릿지' },
  Intro: { en: 'Intro', zh: '前奏', ja: 'イントロ', ko: '인트로' },
  Outro: { en: 'Outro', zh: '尾声', ja: 'アウトロ', ko: '아웃트로' },
  Hook: { en: 'Hook', zh: '副歌', ja: 'フック', ko: '훅' },
  Rap: { en: 'Rap', zh: '说唱', ja: 'ラップ', ko: '랩' },
};

// 相似度计算（防御式处理 tags：可能是数组/字符串/null）
function getTagsText(song: Song): string {
  const t = song.tags as unknown;
  if (Array.isArray(t)) return (t as string[]).filter(Boolean).join(' ');
  if (typeof t === 'string') return t;
  return '';
}

function tokenize(song: Song): Set<string> {
  const src = [song.style || '', song.lyrics ? song.lyrics.split('\n').slice(0, 8).join(' ') : '', getTagsText(song)].join(' ');
  return new Set(
    src.toLowerCase().split(/[^a-z0-9\u4e00-\u9fa5]+/).filter((t) => t.length > 1),
  );
}

function similarity(a: Song, b: Song): number {
  const ta = tokenize(a);
  const tb = tokenize(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  ta.forEach((t) => { if (tb.has(t)) inter++; });
  return inter / Math.sqrt(ta.size * tb.size);
}

// 从歌曲 id/标题生成确定性氛围渐变色
function ambientGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash + seed.charCodeAt(i)) | 0;
  }
  const palettes = [
    ['#1e1b4b', '#4c1d95', '#831843'],
    ['#0c1929', '#1e3a8a', '#0e7490'],
    ['#16081f', '#581c87', '#9d174d'],
    ['#0a0f1e', '#1d4ed8', '#0f766e'],
    ['#1c0a14', '#831843', '#b45309'],
    ['#0d0d1a', '#3b0764', '#065f46'],
  ];
  const p = palettes[Math.abs(hash) % palettes.length];
  return `radial-gradient(120% 120% at 20% 15%, ${p[0]} 0%, ${p[1]} 48%, ${p[2]} 100%)`;
}

interface LyricSection { tag: string; lines: string[]; }

function parseLyrics(lyrics?: string): LyricSection[] {
  if (!lyrics || typeof lyrics !== 'string') return [];
  const sections: LyricSection[] = [];
  let current: LyricSection | null = null;
  for (const raw of lyrics.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^\[(.+)\]$/);
    if (m) {
      const tag = m[1].trim();
      // 跳过 LRC 时间戳行 [00:12.34]
      if (/^\d{1,2}:\d{2}/.test(tag)) {
        if (current) current.lines.push(line);
        continue;
      }
      current = { tag, lines: [] };
      sections.push(current);
    } else {
      if (!current) {
        current = { tag: '', lines: [] };
        sections.push(current);
      }
      current.lines.push(line);
    }
  }
  return sections;
}

function fmt(t: number): string {
  if (!isFinite(t) || t < 0) return '0:00';
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const NowPlaying: React.FC<NowPlayingProps> = ({
  song, isPlaying, currentTime, duration,
  onSeek, onTogglePlay, onNext, onPrevious, onClose,
  isLiked, onToggleLike, onReusePrompt,
  queue, queueIndex, onPlayAt, onPlaySimilar, onSongUpdate,
}) => {
  const { language } = useI18n();
  const { token, user } = useAuth();
  const lang: Lang = (language as Lang) || 'zh';
  const t = copy[lang];

  const [showQueue, setShowQueue] = useState(false);
  const [isEditingLyrics, setIsEditingLyrics] = useState(false);
  const [lyricsDraft, setLyricsDraft] = useState('');
  const [isSavingLyrics, setIsSavingLyrics] = useState(false);
  const [lyricsError, setLyricsError] = useState<string | null>(null);

  const seed = song?.id || song?.title || 'song';
  const gradient = useMemo(() => ambientGradient(seed), [seed]);
  const sections = useMemo(() => parseLyrics(song?.lyrics), [song?.lyrics]);

  const similar = useMemo(() => {
    if (!song) return [];
    return queue
      .filter((s) => s.id !== song.id && !s.isGenerating)
      .map((s) => ({ song: s, score: similarity(song, s) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.song);
  }, [song, queue]);

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const isOwner = !!user && !!song && user.id === (song as any).userId;

  const startEditLyrics = () => {
    if (!song) return;
    setLyricsDraft(song.lyrics || '');
    setLyricsError(null);
    setIsEditingLyrics(true);
  };

  const saveLyrics = async () => {
    if (!song || !isOwner || !token) return;
    const trimmed = lyricsDraft.trim();
    if (trimmed === (song.lyrics || '')) {
      setIsEditingLyrics(false);
      return;
    }
    setIsSavingLyrics(true);
    setLyricsError(null);
    try {
      await songsApi.updateSong(song.id, { lyrics: trimmed }, token);
      onSongUpdate?.({ ...song, lyrics: trimmed });
      setIsEditingLyrics(false);
    } catch (err) {
      setLyricsError(err instanceof Error ? err.message : 'Failed to save lyrics');
    } finally {
      setIsSavingLyrics(false);
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !duration) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(ratio * duration);
  };

  if (!song) return null;

  return (
    <div className="fixed inset-0 z-[70] flex flex-col overflow-hidden text-white">
      {/* 氛围背景 */}
      <div className="absolute inset-0" style={{ background: gradient }} />
      <div className="absolute inset-0 bg-black/45 backdrop-blur-sm" />
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-pink-500/20 blur-3xl halo-pulse pointer-events-none" />
      <div className="absolute -bottom-32 -left-24 w-[28rem] h-[28rem] rounded-full bg-cyan-400/10 blur-3xl pointer-events-none" />

      {/* 顶部栏 */}
      <div className="relative flex items-center justify-between px-4 md:px-8 py-3 flex-shrink-0">
        <button
          onClick={onClose}
          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur flex items-center justify-center transition-colors tap-highlight-none"
          title={t.close}
        >
          <ChevronDown size={22} />
        </button>
        <div className="text-xs md:text-sm font-semibold uppercase tracking-[0.2em] text-white/70">{t.nowPlaying}</div>
        <button
          onClick={() => song && onReusePrompt(song)}
          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur flex items-center justify-center transition-colors tap-highlight-none"
          title={t.reuse}
        >
          <RotateCcw size={18} />
        </button>
      </div>

      {/* 主内容 */}
      <div className="relative flex-1 min-h-0 flex flex-col lg:flex-row gap-6 lg:gap-12 px-4 md:px-12 pb-4 overflow-y-auto custom-scrollbar">
        {/* 左：唱片 + 信息 + 相似 */}
        <div className="lg:w-[44%] flex flex-col items-center flex-shrink-0">
          <div className="relative mt-2 lg:mt-6">
            {/* 光晕 */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-pink-500/30 to-purple-500/30 blur-2xl halo-pulse" />
            {/* 唱片 */}
            <div className={`relative w-52 h-52 md:w-72 md:h-72 rounded-full overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.5)] ring-4 ring-white/10 ${isPlaying ? 'record-spin' : 'record-spin record-paused'}`}>
              <AlbumCover seed={seed} size="full" className="w-full h-full" />
              <div className="absolute inset-0 rounded-full ring-8 ring-black/30" />
              {/* 唱片中心 */}
              <div className="absolute inset-0 m-auto w-12 h-12 md:w-16 md:h-16 rounded-full bg-black/60 backdrop-blur border border-white/20 flex items-center justify-center">
                <Music2 size={20} className="text-white/80" />
              </div>
            </div>
          </div>

          {/* 歌曲信息 */}
          <div className="text-center mt-6 lg:mt-8 max-w-full px-2">
            <h2 className="text-xl md:text-3xl font-extrabold truncate drop-shadow">{song.title || 'Untitled'}</h2>
            <p className="text-sm md:text-base text-white/60 mt-1 truncate">{song.creator || song.style || 'ACE-Step'}</p>
            <button
              onClick={onToggleLike}
              className="mt-3 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur text-sm font-semibold transition-colors tap-highlight-none"
            >
              <Heart size={16} className={isLiked ? 'fill-pink-500 text-pink-500' : ''} />
              {isLiked ? (lang === 'zh' ? '已收藏' : lang === 'ja' ? 'お気に入り' : lang === 'ko' ? '좋아요' : 'Liked') : (lang === 'zh' ? '收藏' : lang === 'ja' ? 'お気に入り' : lang === 'ko' ? '좋아요' : 'Like')}
            </button>
          </div>

          {/* 相似推荐 */}
          {similar.length > 0 && (
            <div className="w-full mt-6 lg:mt-8">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60 mb-3 px-1">
                <Sparkles size={14} className="text-pink-300" />
                {t.similar}
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
                {similar.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => onPlaySimilar(s, similar)}
                    className="similar-card flex-shrink-0 w-28 rounded-2xl overflow-hidden bg-white/10 border border-white/10 backdrop-blur text-left group"
                  >
                    <div className="relative w-28 h-28">
                      <AlbumCover seed={s.id || s.title || 'x'} size="full" className="w-full h-full" />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="w-9 h-9 rounded-full bg-white/90 text-zinc-900 flex items-center justify-center">
                          <Play size={16} className="ml-0.5" />
                        </div>
                      </div>
                    </div>
                    <div className="p-2">
                      <div className="text-xs font-semibold truncate">{s.title || 'Untitled'}</div>
                      <div className="text-[10px] text-white/50 truncate">{s.style || ''}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 右：歌词 */}
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60 mb-3 px-1">
            <Sparkles size={14} className="text-cyan-300" />
            {t.lyrics}
            <div className="flex-1" />
            {isOwner && !isEditingLyrics && (
              <button
                onClick={startEditLyrics}
                className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur text-[10px] font-semibold normal-case tracking-normal transition-colors tap-highlight-none"
              >
                <RotateCcw size={11} className="rotate-90" />
                {lang === 'zh' ? '编辑歌词' : lang === 'ja' ? '歌詞を編集' : lang === 'ko' ? '가사 편집' : 'Edit Lyrics'}
              </button>
            )}
          </div>

          {isEditingLyrics ? (
            <div className="flex-1 min-h-[180px] lg:min-h-0 flex flex-col rounded-2xl bg-black/25 backdrop-blur border border-white/10 p-4 lyric-fade">
              <textarea
                value={lyricsDraft}
                onChange={(e) => setLyricsDraft(e.target.value)}
                rows={12}
                className="flex-1 w-full rounded-xl bg-white/5 border border-white/10 p-4 text-sm font-mono text-white/90 focus:outline-none focus:border-pink-400/50 resize-y custom-scrollbar placeholder-white/30"
                placeholder={song.lyrics || ''}
              />
              <p className="mt-2 text-[10px] text-white/40 leading-relaxed">
                {lang === 'zh' ? '删掉模型没唱到的行，让歌词与演唱一致；保存后播放器与曲库同步更新。' : 'Delete the lines the model didn\'t sing so the lyrics match the vocals.'}
              </p>
              {lyricsError && <p className="mt-1 text-[11px] text-red-400">{lyricsError}</p>}
              <div className="flex justify-end gap-2 mt-3">
                <button
                  onClick={() => setIsEditingLyrics(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                >
                  {lang === 'zh' ? '取消' : lang === 'ja' ? 'キャンセル' : lang === 'ko' ? '취소' : 'Cancel'}
                </button>
                <button
                  onClick={saveLyrics}
                  disabled={isSavingLyrics}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-pink-500 to-purple-600 hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  {isSavingLyrics ? (lang === 'zh' ? '保存中...' : 'Saving...') : (lang === 'zh' ? '保存' : lang === 'ja' ? '保存' : lang === 'ko' ? '저장' : 'Save')}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-[180px] lg:min-h-0 overflow-y-auto custom-scrollbar rounded-2xl bg-black/25 backdrop-blur border border-white/10 p-5 md:p-6 lyric-fade">
              {sections.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-white/40 text-sm gap-2">
                  <Music2 size={28} className="opacity-50" />
                  {t.noLyrics}
                </div>
              ) : (
                <div className="space-y-5">
                  {sections.map((sec, i) => {
                    const tagName = sec.tag ? (sectionTagNames[sec.tag]?.[lang] || sec.tag) : '';
                    return (
                      <div key={i}>
                        {tagName && (
                          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-pink-300/80 mb-1.5">
                            {tagName}
                          </div>
                        )}
                        {sec.lines.map((line, j) => (
                          <div key={j} className="text-sm md:text-base leading-relaxed text-white/85 whitespace-pre-wrap">
                            {line}
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 底部控制条 */}
      <div className="relative flex-shrink-0 px-4 md:px-12 pb-4 md:pb-6 pt-2">
        {/* 进度条 */}
        <div className="flex items-center gap-3 text-[11px] text-white/60 font-medium tabular-nums">
          <span className="w-10 text-right">{fmt(currentTime)}</span>
          <div
            className="flex-1 h-1.5 rounded-full bg-white/15 cursor-pointer group"
            onClick={handleSeek}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-pink-400 via-purple-400 to-cyan-400 relative"
              style={{ width: `${progress}%` }}
            >
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
          <span className="w-10">{fmt(duration)}</span>
        </div>

        {/* 控制按钮 */}
        <div className="flex items-center justify-center gap-4 md:gap-6 mt-3">
          <button onClick={onPrevious} className="w-11 h-11 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors tap-highlight-none">
            <SkipBack size={22} />
          </button>
          <button
            onClick={onTogglePlay}
            className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-white text-zinc-900 flex items-center justify-center shadow-[0_8px_30px_rgba(0,0,0,0.4)] hover:scale-105 transition-transform tap-highlight-none"
          >
            {isPlaying ? <Pause size={26} className="fill-current" /> : <Play size={26} className="ml-1 fill-current" />}
          </button>
          <button onClick={onNext} className="w-11 h-11 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors tap-highlight-none">
            <SkipForward size={22} />
          </button>
          <button
            onClick={() => setShowQueue(!showQueue)}
            className={`ml-2 flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors tap-highlight-none ${showQueue ? 'bg-white/25 text-white' : 'bg-white/10 text-white/70 hover:bg-white/20'}`}
          >
            <ListMusic size={15} />
            {t.queue}
            <span className="opacity-70">{queue.length}</span>
          </button>
        </div>

        {/* 队列折叠面板 */}
        {showQueue && (
          <div className="mt-3 max-h-44 overflow-y-auto custom-scrollbar rounded-2xl bg-black/40 backdrop-blur border border-white/10 p-2 lyric-fade">
            {queue.length === 0 ? (
              <div className="text-center text-white/40 text-sm py-4">{t.queue} —</div>
            ) : (
              queue.map((q, i) => (
                <button
                  key={q.id}
                  onClick={() => onPlayAt(i)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-colors tap-highlight-none ${i === queueIndex ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10'}`}
                >
                  <span className="w-5 text-xs text-white/40 text-right tabular-nums flex-shrink-0">{i + 1}</span>
                  <div className="w-8 h-8 rounded-lg overflow-hidden flex-shrink-0">
                    <AlbumCover seed={q.id || q.title || 'q'} size="full" className="w-full h-full" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{q.title || 'Untitled'}</div>
                    <div className="text-[11px] text-white/50 truncate">{q.style || ''}</div>
                  </div>
                  {i === queueIndex && isPlaying && (
                    <span className="flex gap-[2px] items-end h-3 flex-shrink-0">
                      {[0, 1, 2].map((b) => (
                        <span key={b} className="w-[3px] bg-pink-400 rounded-full music-bar-anim" style={{ animationDelay: `${b * 0.15}s` }} />
                      ))}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
