import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ALQAMI_ARTIFACTS, type AlqamiArtifact } from '../data/alqamiArtifacts';
import { assetUrl } from '../utils/assetUrl';

/*
 * Play and discover: the family games of the Alqami iOS app, brought to ALQAMI on the web.
 *  - Dig it up: brush the earth away to uncover an object.
 *  - Mend the piece: tiles of an object's photo; tap two to swap them until it's whole.
 *  - Find the detail: a close-up of part of an object; tap where it is on the whole photo.
 *  - Put them in time order: four objects from different eras, oldest first.
 *  - My cards: every object found, kept on this device (no account).
 */

type Lang = 'ar' | 'en';
type Game = 'menu' | 'dig' | 'mend' | 'detail' | 'time' | 'cards';
const LANG_KEY = 'alqami.object.lang';
const CARDS_KEY = 'alqami.play.cards';

const withPhoto = ALQAMI_ARTIFACTS.filter((a) => a.image);
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const t = (lang: Lang, ar: string, en: string) => (lang === 'ar' ? ar : en);

function useCards() {
  const [cards, setCards] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(CARDS_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const collect = (id: string) =>
    setCards((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem(CARDS_KEY, JSON.stringify(next));
      } catch {
        /* private mode: the cards last for this visit */
      }
      return next;
    });
  return { cards, collect };
}

export function PlayApp() {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem(LANG_KEY) as Lang) || 'ar');
  const [game, setGame] = useState<Game>('menu');
  const { cards, collect } = useCards();

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const games: Array<{ id: Game; icon: string; ar: string; en: string; arText: string; enText: string }> = [
    { id: 'dig', icon: '⛏️', ar: 'احفر واكتشف', en: 'Dig it up', arText: 'أزل التراب بإصبعك لتكشف قطعة مدفونة.', enText: 'Brush the earth away to uncover a buried object.' },
    { id: 'mend', icon: '🧩', ar: 'أصلح القطعة', en: 'Mend the piece', arText: 'بدّل القطع حتى تعود الصورة كاملة.', enText: 'Swap the tiles until the picture is whole again.' },
    { id: 'detail', icon: '🔍', ar: 'جد التفصيل', en: 'Find the detail', arText: 'أين هذا الجزء من القطعة؟', enText: 'Where is this part of the object?' },
    { id: 'time', icon: '⏳', ar: 'رتّبها في الزمن', en: 'Put them in time order', arText: 'من الأقدم إلى الأحدث.', enText: 'From the oldest to the newest.' },
    { id: 'cards', icon: '🃏', ar: 'بطاقاتي', en: 'My cards', arText: 'كل قطعة وجدتها.', enText: 'Every object you have found.' },
  ];

  return (
    <div className="min-h-[100dvh] px-4 pb-10 pt-[max(16px,env(safe-area-inset-top))]">
      <header className="mx-auto mb-5 flex max-w-xl items-center gap-3">
        {game !== 'menu' && (
          <button onClick={() => setGame('menu')} className="rounded-full bg-white/10 px-3 py-1.5 text-sm" aria-label={t(lang, 'رجوع', 'Back')}>
            {lang === 'ar' ? '→' : '←'}
          </button>
        )}
        <h1 className="flex-1 text-xl font-bold text-[#d9b061]">{t(lang, 'العب واكتشف', 'Play and discover')}</h1>
        <button onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} className="rounded-full bg-white/10 px-3 py-1.5 text-sm">
          {lang === 'ar' ? 'English' : 'العربية'}
        </button>
      </header>
      <main className="mx-auto max-w-xl">
        {game === 'menu' && (
          <div className="grid gap-3">
            {games.map((g) => (
              <button key={g.id} onClick={() => setGame(g.id)} className="flex items-center gap-4 rounded-2xl bg-white/[0.06] p-4 text-start">
                <span className="text-3xl" aria-hidden>{g.icon}</span>
                <span>
                  <span className="block font-semibold">{t(lang, g.ar, g.en)}</span>
                  <span className="block text-sm text-white/60">{t(lang, g.arText, g.enText)}</span>
                </span>
              </button>
            ))}
            <p className="mt-2 text-center text-xs text-white/50">
              {t(lang, `جمعت ${cards.length} من ${ALQAMI_ARTIFACTS.length} بطاقة · تُحفظ على هذا الجهاز فقط`, `${cards.length} of ${ALQAMI_ARTIFACTS.length} cards collected · kept on this device only`)}
            </p>
          </div>
        )}
        {game === 'dig' && <Dig lang={lang} onFound={collect} />}
        {game === 'mend' && <Mend lang={lang} onFound={collect} />}
        {game === 'detail' && <DetailHunt lang={lang} onFound={collect} />}
        {game === 'time' && <TimeOrder lang={lang} onFound={collect} />}
        {game === 'cards' && <Cards lang={lang} cards={cards} />}
      </main>
    </div>
  );
}

type GameProps = { lang: Lang; onFound: (id: string) => void };

function Reveal({ lang, artifact, onAgain }: { lang: Lang; artifact: AlqamiArtifact; onAgain: () => void }) {
  return (
    <div className="mt-4 rounded-2xl bg-white/[0.06] p-4">
      <div className="font-semibold text-[#d9b061]">{artifact.title[lang]}</div>
      <div className="text-sm text-white/60">{artifact.period[lang]}</div>
      <p className="mt-2 line-clamp-4 text-sm">{artifact.description[lang]}</p>
      <div className="mt-3 flex gap-2">
        <a href={`./object.html?artifact=${encodeURIComponent(artifact.id)}`} className="rounded-full bg-[#d9b061] px-4 py-2 text-sm font-semibold text-black">
          {t(lang, 'افتح القطعة', 'Open the object')}
        </a>
        <button onClick={onAgain} className="rounded-full bg-white/10 px-4 py-2 text-sm">{t(lang, 'مرة أخرى', 'Again')}</button>
      </div>
    </div>
  );
}

// ── Dig it up ──
function Dig({ lang, onFound }: GameProps) {
  const [artifact, setArtifact] = useState(() => pick(withPhoto));
  const [found, setFound] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cleared = useRef(new Set<number>());
  const cells = 24;

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const size = c.clientWidth;
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#6b4f33';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 260; i++) {
      const shade = 60 + ((i * 13) % 40);
      ctx.fillStyle = `rgb(${shade + 40},${shade + 20},${shade})`;
      ctx.beginPath();
      ctx.ellipse(((i * 7919) % 1000) / 1000 * size, ((i * 104729) % 1000) / 1000 * size, 2 + ((i * 31) % 6), 2 + ((i * 17) % 5), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    cleared.current = new Set();
    setFound(false);
  }, [artifact]);

  const brush = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (found || e.buttons === 0) return;
    const c = canvas.current!;
    const rect = c.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    const ctx = c.getContext('2d')!;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.fill();
    const cell = rect.width / cells;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const cx = Math.floor(x / cell) + dx, cy = Math.floor(y / cell) + dy;
      if (cx >= 0 && cy >= 0 && cx < cells && cy < cells) cleared.current.add(cy * cells + cx);
    }
    if (cleared.current.size / (cells * cells) > 0.7) {
      setFound(true);
      onFound(artifact.id);
      navigator.vibrate?.(60);
    }
  };

  return (
    <div>
      <p className="mb-3 text-center">{found ? artifact.title[lang] : t(lang, 'شيء مدفون هنا… أزِل التراب بإصبعك.', 'Something is buried here… brush the earth away.')}</p>
      <div className="relative aspect-square overflow-hidden rounded-2xl">
        <img src={assetUrl(artifact.image)} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <canvas ref={canvas} onPointerMove={brush} onPointerDown={brush}
          className={`absolute inset-0 h-full w-full touch-none transition-opacity duration-700 ${found ? 'opacity-0' : ''}`}
          aria-label={t(lang, 'منطقة الحفر', 'Dig site')} />
      </div>
      {found && <Reveal lang={lang} artifact={artifact} onAgain={() => setArtifact(pick(withPhoto))} />}
    </div>
  );
}

// ── Mend the piece ──
function Mend({ lang, onFound }: GameProps) {
  const [size, setSize] = useState(3);
  const [artifact, setArtifact] = useState(() => pick(withPhoto));
  const [order, setOrder] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const solved = order.length > 0 && order.every((v, i) => v === i);

  useEffect(() => {
    const ordered = Array.from({ length: size * size }, (_, i) => i);
    let next = [...ordered];
    do next.sort(() => Math.random() - 0.5); while (next.every((v, i) => v === i));
    setOrder(next);
    setMoves(0);
    setPicked(null);
  }, [size, artifact]);

  const tap = (slot: number) => {
    if (solved) return;
    if (picked === null) return setPicked(slot);
    if (picked !== slot) {
      const next = [...order];
      [next[picked], next[slot]] = [next[slot], next[picked]];
      setOrder(next);
      setMoves(moves + 1);
      if (next.every((v, i) => v === i)) {
        onFound(artifact.id);
        navigator.vibrate?.(60);
      }
    }
    setPicked(null);
  };

  return (
    <div>
      <div className="mb-3 flex justify-center gap-2" dir="ltr">
        {[3, 4, 5].map((n) => (
          <button key={n} onClick={() => setSize(n)} className={`rounded-full px-3 py-1 text-sm ${size === n ? 'bg-[#d9b061] text-black' : 'bg-white/10'}`}>
            {n === 3 ? t(lang, 'سهل', 'Easy') : n === 4 ? t(lang, 'متوسط', 'Medium') : t(lang, 'صعب', 'Hard')}
          </button>
        ))}
      </div>
      <div className="grid aspect-square overflow-hidden rounded-2xl" dir="ltr" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
        {order.map((piece, slot) => (
          <button key={slot} onClick={() => tap(slot)} aria-label={t(lang, `قطعة ${slot + 1}`, `Tile ${slot + 1}`)}
            className={`aspect-square ${picked === slot ? 'outline outline-4 -outline-offset-4 outline-[#d9b061]' : ''} ${solved ? '' : 'border border-black/30'}`}
            style={{
              backgroundImage: `url(${assetUrl(artifact.image)})`,
              backgroundSize: `${size * 100}% ${size * 100}%`,
              backgroundPosition: `${((piece % size) / (size - 1)) * 100}% ${(Math.floor(piece / size) / (size - 1)) * 100}%`,
            }} />
        ))}
      </div>
      <p className="mt-3 text-center text-sm text-white/60">{t(lang, `الحركات: ${moves}`, `Moves: ${moves}`)}</p>
      {solved && <Reveal lang={lang} artifact={artifact} onAgain={() => setArtifact(pick(withPhoto))} />}
    </div>
  );
}

// ── Find the detail ──
function DetailHunt({ lang, onFound }: GameProps) {
  const [artifact, setArtifact] = useState(() => pick(withPhoto));
  const [result, setResult] = useState<boolean | null>(null);
  const [tries, setTries] = useState(0);
  const target = useMemo(() => {
    const side = 0.2 + Math.random() * 0.08;
    return { x: 0.18 + Math.random() * (0.64 - side), y: 0.18 + Math.random() * (0.64 - side), side };
  }, [artifact]);

  const tap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (result !== null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const u = (e.clientX - rect.left) / rect.width, v = (e.clientY - rect.top) / rect.height;
    const pad = target.side * 0.25;
    const hit = u >= target.x - pad && u <= target.x + target.side + pad && v >= target.y - pad && v <= target.y + target.side + pad;
    if (hit) {
      setResult(true);
      onFound(artifact.id);
      navigator.vibrate?.(60);
    } else if (tries + 1 >= 2) setResult(false);
    else setTries(tries + 1);
  };

  const zoom = 1 / target.side;
  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <div className="h-28 w-28 shrink-0 rounded-xl border-2 border-[#d9b061]" dir="ltr"
          style={{
            backgroundImage: `url(${assetUrl(artifact.image)})`,
            backgroundSize: `${zoom * 100}% ${zoom * 100}%`,
            backgroundPosition: `${(target.x / (1 - target.side)) * 100}% ${(target.y / (1 - target.side)) * 100}%`,
          }} />
        <p className="text-sm">{t(lang, 'أين هذا الجزء من القطعة؟ اضغط عليه في الصورة الكاملة.', 'Where is this part of the object? Tap it on the whole photo.')}</p>
      </div>
      <div className="relative aspect-square overflow-hidden rounded-2xl" dir="ltr" onClick={tap}>
        <img src={assetUrl(artifact.image)} alt={t(lang, 'الصورة الكاملة للقطعة', 'The whole photo of the object')} className="absolute inset-0 h-full w-full object-fill" />
        {result !== null && (
          <div className="absolute border-[3px] border-[#d9b061]"
            style={{ left: `${target.x * 100}%`, top: `${target.y * 100}%`, width: `${target.side * 100}%`, height: `${target.side * 100}%` }} />
        )}
      </div>
      {result !== null && (
        <>
          <p className="mt-3 text-center font-semibold">{result ? t(lang, 'أحسنت! هنا بالضبط.', 'Well spotted! Right there.') : t(lang, 'ليس هنا. الإطار الذهبي يريك مكانه.', 'Not there. The gold frame shows where it is.')}</p>
          <Reveal lang={lang} artifact={artifact} onAgain={() => { setArtifact(pick(withPhoto)); setResult(null); setTries(0); }} />
        </>
      )}
    </div>
  );
}

// ── Put them in time order ──
/** An approximate year (negative = BCE) from a period: "ca. 1400–1200 BCE", "6th century BCE", "1801", "1281 هـ". */
export function yearOf(period: string): number | null {
  const text = period.toLowerCase();
  if (!text.trim()) return null;
  const bce = /bce|\bbc\b|ق\.م/.test(text);
  const hijri = /هـ|\bah\b/.test(text);
  const numbers = (text.match(/\d{1,4}/g) || []).map(Number);
  if (!numbers.length) return null;
  if (text.includes('century')) {
    const middle = (numbers[0] - 1) * 100 + 50;
    return bce ? -middle : middle;
  }
  let value = numbers.length >= 2 && numbers[1] > 99 ? (numbers[0] + numbers[1]) / 2 : numbers[0];
  if (hijri) value = Math.round(value * 0.97) + 622;
  return bce ? -value : value;
}

function TimeOrder({ lang, onFound }: GameProps) {
  const deal = () => {
    const dated = withPhoto.map((a) => ({ a, year: yearOf(a.period.en) })).filter((x): x is { a: AlqamiArtifact; year: number } => x.year !== null);
    const chosen: Array<{ a: AlqamiArtifact; year: number }> = [];
    for (const c of dated.sort(() => Math.random() - 0.5)) {
      if (chosen.length >= 4) break;
      if (chosen.every((x) => Math.abs(x.year - c.year) >= 100)) chosen.push(c);
    }
    do chosen.sort(() => Math.random() - 0.5); while (chosen.length > 1 && chosen.every((x, i) => i === 0 || chosen[i - 1].year <= x.year));
    return chosen;
  };
  const [items, setItems] = useState(deal);
  const [checked, setChecked] = useState(false);
  const correct = items.every((x, i) => i === 0 || items[i - 1].year <= x.year);
  const move = (i: number, d: number) => {
    const j = i + d;
    if (checked || j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next);
  };
  return (
    <div>
      <p className="mb-3 text-sm">{t(lang, 'رتّبها من الأقدم (في الأعلى) إلى الأحدث بالأسهم.', 'Order them from the oldest (top) to the newest with the arrows.')}</p>
      <div className="grid gap-2">
        {items.map((x, i) => (
          <div key={x.a.id} className="flex items-center gap-3 rounded-2xl bg-white/[0.06] p-2">
            <img src={assetUrl(x.a.image)} alt="" className="h-16 w-16 rounded-xl object-cover" />
            <div className="flex-1">
              <div className="line-clamp-2 text-sm font-semibold">{x.a.title[lang]}</div>
              {checked && <div className="text-xs text-[#d9b061]">{x.a.period[lang]}</div>}
            </div>
            {!checked && (
              <div className="flex flex-col gap-1">
                <button onClick={() => move(i, -1)} className="rounded-full bg-white/10 px-2" aria-label={t(lang, 'أقدم', 'Older')}>▲</button>
                <button onClick={() => move(i, 1)} className="rounded-full bg-white/10 px-2" aria-label={t(lang, 'أحدث', 'Newer')}>▼</button>
              </div>
            )}
          </div>
        ))}
      </div>
      {checked ? (
        <div className="mt-4 text-center">
          <p className="font-semibold">{correct ? t(lang, 'صحيح!', 'Correct!') : t(lang, 'ليس تماماً. انظر إلى التواريخ.', 'Not quite. Look at the dates.')}</p>
          <button onClick={() => { setItems(deal()); setChecked(false); }} className="mt-2 rounded-full bg-white/10 px-4 py-2 text-sm">{t(lang, 'أربع قطع جديدة', 'Four new objects')}</button>
        </div>
      ) : (
        <button onClick={() => { setChecked(true); if (correct) items.forEach((x) => onFound(x.a.id)); }}
          className="mt-4 w-full rounded-full bg-[#d9b061] py-3 font-semibold text-black">{t(lang, 'تحقّق', 'Check')}</button>
      )}
    </div>
  );
}

// ── My cards ──
function Cards({ lang, cards }: { lang: Lang; cards: string[] }) {
  const found = ALQAMI_ARTIFACTS.filter((a) => cards.includes(a.id));
  return (
    <div>
      <p className="mb-3 text-center">{t(lang, `جمعت ${found.length} من ${ALQAMI_ARTIFACTS.length} بطاقة`, `${found.length} of ${ALQAMI_ARTIFACTS.length} cards collected`)}</p>
      {found.length === 0 && <p className="text-center text-sm text-white/60">{t(lang, 'احفر وأصلح وابحث لتجمع البطاقات.', 'Dig, mend and search to collect cards.')}</p>}
      <div className="grid grid-cols-2 gap-3">
        {found.map((a) => (
          <a key={a.id} href={`./object.html?artifact=${encodeURIComponent(a.id)}`} className="rounded-2xl border border-[#d9b061]/70 bg-white/[0.06] p-2">
            <img src={assetUrl(a.image)} alt="" className="h-32 w-full rounded-xl object-cover" />
            <div className="mt-1 line-clamp-2 text-xs font-semibold">{a.title[lang]}</div>
            <div className="text-[10px] text-white/60">{a.period[lang]}</div>
          </a>
        ))}
      </div>
    </div>
  );
}
