import { useEffect, useRef, useState, useCallback } from 'react';
import { Skull, Zap, Flame, ChevronRight } from 'lucide-react';
import { Dialog } from '@/components/retroui/Dialog';
import { Button } from '@/components/retroui/Button';
import { Loader } from '@/components/retroui/Loader';
import { getBosses, getBossQuestions } from '@/services/bossBattleService';

// ─── Constants ────────────────────────────────────────────────────────────────
const BASE_DAMAGE   = 25;
const STREAK_BONUS  = 3;
const PLAYER_DAMAGE = 20;
const BASE_AURA     = 100;
const AURA_STREAK   = 20;

const WIN_MSGS  = ["W ANSWER SIGMA", "BOSS IS COOKED", "RATIO'D", "AURA RISING", "BUSSIN FR", "SHEESH"];
const LOSE_MSGS = ["L + RATIO", "YOU LOST AURA", "BOSS ATTACKS", "GET COOKED", "NPC MOVE", "TOUCH GRASS"];

function shuffle(arr) { return [...arr].sort(() => Math.random() - 0.5); }
function rand(arr)    { return arr[Math.floor(Math.random() * arr.length)]; }

// ─── HP Bar ───────────────────────────────────────────────────────────────────
function HpBar({ label, current, max, color }) {
    const pct = Math.max(0, Math.round((current / max) * 100));
    return (
        <div className="mb-2">
            <p className="text-xs font-head text-muted-foreground mb-1 tracking-widest uppercase">
                {label} — <span className="text-foreground font-bold">{current}</span> / {max}
            </p>
            <div className="h-3 bg-muted border-2 border-black rounded-sm overflow-hidden">
                <div
                    className="h-full rounded-sm transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: color }}
                />
            </div>
        </div>
    );
}

// ─── Floating damage numbers ──────────────────────────────────────────────────
function FloatingDmg({ items }) {
    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {items.map(({ id, text, color, x }) => (
                <span
                    key={id}
                    className="absolute font-head font-black text-2xl animate-float-up select-none"
                    style={{ color, left: `${x}%`, top: '30%' }}
                >
                    {text}
                </span>
            ))}
        </div>
    );
}

// ─── Boss Select Screen ───────────────────────────────────────────────────────
function BossSelect({ bosses, onSelect }) {
    return (
        <div className="space-y-3 pt-4">
            <p className="text-xs font-head text-muted-foreground tracking-widest uppercase text-center">
                Choose your opponent
            </p>
            <div className="space-y-2">
                {bosses.map((b) => (
                    <button
                        key={b.id}
                        onClick={() => onSelect(b)}
                        className="w-full flex items-center gap-3 border-2 border-black rounded px-3 py-2 bg-background hover:bg-muted hover:translate-x-[1px] hover:translate-y-[1px] transition-all duration-100 cursor-pointer group"
                    >
                        <div className="w-10 h-10 rounded border-2 border-black bg-muted overflow-hidden flex-shrink-0 flex items-center justify-center">
                            <img
                                src={b.imageUrl}
                                alt={b.name}
                                className="w-full h-full object-cover"
                                onError={(e) => { e.target.style.display = 'none'; }}
                            />
                        </div>
                        <div className="flex-1 text-left">
                            <p className="font-head font-black text-sm tracking-wide uppercase">{b.name}</p>
                            <p className="text-xs font-head tracking-widest" style={{ color: b.accentColor || '#f97316' }}>
                                {b.phase}
                            </p>
                        </div>
                        <div className="text-right flex-shrink-0">
                            <p className="text-xs text-muted-foreground font-head tracking-widest uppercase">HP</p>
                            <p className="font-head font-black text-sm" style={{ color: b.accentColor }}>{b.hp}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors flex-shrink-0" />
                    </button>
                ))}
            </div>
        </div>
    );
}

// ─── Main component ───────────────────────────────────────────────────────────
// Phases: loading | error | select | idle | battle | result
export default function BossBattle({ open, onClose, preloadedBosses = [], preloadedQuestions = [] }) {
    const [phase, setPhase]         = useState('loading');
    const [bosses, setBosses]       = useState([]);
    const [boss, setBoss]           = useState(null);
    const [questions, setQuestions] = useState([]);
    const [errorMsg, setErrorMsg]   = useState('');

    const [bossHp, setBossHp]       = useState(0);
    const [playerHp, setPlayerHp]   = useState(100);
    const [streak, setStreak]       = useState(0);
    const [aura, setAura]           = useState(0);
    const [battleMsg, setBattleMsg] = useState('');
    const [currentQ, setCurrentQ]   = useState(null);
    const [opts, setOpts]           = useState([]);
    const [picked, setPicked]       = useState(null);
    const [floats, setFloats]       = useState([]);
    const [bossHurt, setBossHurt]   = useState(false);
    const [won, setWon]             = useState(null);
    const [imgLoaded, setImgLoaded] = useState(false);

    const qIdxRef    = useRef(0);
    const shuffledQR = useRef([]);
    const activeRef  = useRef(false);

    // ── Load ──────────────────────────────────────────────────────────────────
    const loadData = useCallback(async () => {
        setImgLoaded(false);

        if (preloadedBosses.length && preloadedQuestions.length) {
            setBosses(preloadedBosses);
            setQuestions(preloadedQuestions);
            setPhase('select');
            return;
        }

        setPhase('loading');
        try {
            const [bossData, questionData] = await Promise.all([
                getBosses(),
                getBossQuestions(),
            ]);
            if (!bossData.length)     throw new Error('No bosses available.');
            if (!questionData.length) throw new Error('No questions could be generated.');
            setBosses(bossData);
            setQuestions(questionData);
            setPhase('select');
        } catch (err) {
            setErrorMsg(err.message);
            setPhase('error');
        }
    }, [preloadedBosses, preloadedQuestions]);

    useEffect(() => { if (open) loadData(); }, [open, loadData]);

    // ── Select boss → idle ────────────────────────────────────────────────────
    const selectBoss = useCallback((selectedBoss) => {
        setBoss(selectedBoss);
        setBossHp(selectedBoss.hp);
        setPlayerHp(100);
        setImgLoaded(false);
        setWon(null);
        setPhase('idle');
    }, []);

    // ── Start battle ──────────────────────────────────────────────────────────
    const startGame = useCallback(() => {
        if (!boss || !questions.length) return;
        activeRef.current  = true;
        qIdxRef.current    = 0;
        shuffledQR.current = shuffle(questions);
        setBossHp(boss.hp);
        setPlayerHp(100);
        setStreak(0);
        setAura(0);
        setWon(null);
        setPicked(null);
        setCurrentQ(null);
        setOpts([]);
        setFloats([]);
        setBattleMsg('NEW BOSS INCOMING 💀');
        setPhase('battle');
        setTimeout(loadNextQ, 700);
    }, [boss, questions]);

    // ── Next question ─────────────────────────────────────────────────────────
    const loadNextQ = useCallback(() => {
        if (!activeRef.current) return;
        const q = shuffledQR.current[qIdxRef.current % shuffledQR.current.length];
        qIdxRef.current++;
        setCurrentQ(q);
        setOpts(shuffle([q.answer, ...q.wrongAnswers]));
        setPicked(null);
        setBattleMsg('CHOOSE YOUR ANSWER 💀');
    }, []);

    // ── Floating damage ───────────────────────────────────────────────────────
    const spawnFloat = useCallback((text, color) => {
        const id = Date.now() + Math.random();
        setFloats(f => [...f, { id, text, color, x: 20 + Math.random() * 55 }]);
        setTimeout(() => setFloats(f => f.filter(i => i.id !== id)), 950);
    }, []);

    // ── Answer pick ───────────────────────────────────────────────────────────
    const pick = useCallback((optIdx, answer) => {
        if (!activeRef.current || picked !== null || !boss) return;
        const correct = answer === currentQ.answer;
        setPicked({ idx: optIdx, correct });

        if (correct) {
            setBossHurt(true);
            setTimeout(() => setBossHurt(false), 280);
            setStreak(s => {
                const ns  = s + 1;
                const dmg = Math.round(BASE_DAMAGE + ns * STREAK_BONUS);
                spawnFloat('-' + dmg + ' HP', '#cc2200');
                setBossHp(hp => {
                    const nhp = Math.max(0, hp - dmg);
                    if (nhp <= 0) {
                        setTimeout(() => { activeRef.current = false; setWon(true); setPhase('result'); }, 900);
                    } else {
                        setTimeout(loadNextQ, 1100);
                    }
                    return nhp;
                });
                setAura(a => a + Math.round(BASE_AURA + ns * AURA_STREAK));
                return ns;
            });
            setBattleMsg(rand(WIN_MSGS) + ' 🔥');
        } else {
            setStreak(0);
            setPlayerHp(hp => {
                const nhp = Math.max(0, hp - PLAYER_DAMAGE);
                spawnFloat('-' + PLAYER_DAMAGE + ' HP', '#2200cc');
                if (nhp <= 0) {
                    setTimeout(() => { activeRef.current = false; setWon(false); setPhase('result'); }, 900);
                } else {
                    setTimeout(loadNextQ, 1100);
                }
                return nhp;
            });
            setBattleMsg(rand(LOSE_MSGS) + ' 💀');
        }
    }, [currentQ, picked, boss, loadNextQ, spawnFloat]);

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <Dialog open={open} onOpenChange={(o) => { if (!o) { activeRef.current = false; onClose(); } }}>
            <Dialog.Content size="lg" aria-describedby={undefined}>
                <Dialog.Header>
                    <div className="flex items-center gap-2">
                        <Skull className="w-5 h-5 text-destructive" />
                        <span className="font-head font-black text-base tracking-widest uppercase">
                            Boss Battle
                        </span>
                        {boss && phase !== 'select' && (
                            <>
                                <span className="text-muted-foreground">/</span>
                                <span
                                    className="text-xs font-head font-bold tracking-widest uppercase"
                                    style={{ color: boss.accentColor }}
                                >
                                    {boss.phase}
                                </span>
                            </>
                        )}
                    </div>
                </Dialog.Header>

                {/* 48px accounts for the header height */}
                <div className="px-5 pb-5 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 48px)' }}>

                    {/* Loading */}
                    {phase === 'loading' && (
                        <div className="flex flex-col items-center gap-3 py-12 text-muted-foreground">
                            <Loader size="md" />
                            <p className="font-head text-xs tracking-widest uppercase">Loading Arena…</p>
                        </div>
                    )}

                    {/* Error */}
                    {phase === 'error' && (
                        <div className="space-y-4 py-4">
                            <div className="bg-destructive/10 border-2 border-destructive rounded p-4">
                                <p className="text-sm text-destructive font-sans">⚠️ {errorMsg}</p>
                            </div>
                            <Button onClick={loadData} className="w-full justify-center">Retry</Button>
                        </div>
                    )}

                    {/* Select */}
                    {phase === 'select' && (
                        <BossSelect bosses={bosses} onSelect={selectBoss} />
                    )}

                    {/* Idle / Battle / Result */}
                    {(phase === 'idle' || phase === 'battle' || phase === 'result') && boss && (
                        <div className="space-y-4 pt-4">

                            {/* Score bar */}
                            <div className="grid grid-cols-2 border-2 border-black rounded bg-muted px-4 py-2 text-center">
                                <div>
                                    <p className="text-xs font-head text-muted-foreground tracking-widest uppercase">Streak</p>
                                    <p className="font-head font-black text-lg text-foreground flex items-center justify-center gap-1">
                                        <Flame className="w-4 h-4 text-orange-500" />{streak}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs font-head text-muted-foreground tracking-widest uppercase">Aura</p>
                                    <p className="font-head font-black text-lg text-foreground flex items-center justify-center gap-1">
                                        <Zap className="w-4 h-4 text-yellow-500" />{aura}
                                    </p>
                                </div>
                            </div>

                            {/* Arena */}
                            <div className="border-2 border-black rounded bg-muted/30 p-4 relative">
                                <FloatingDmg items={floats} />

                                <div className="text-center mb-3">
                                    <span
                                        className="inline-block text-xs font-head font-bold tracking-widest uppercase px-2 py-0.5 border-2 rounded mb-1"
                                        style={{
                                            color: boss.accentColor,
                                            borderColor: boss.accentColor,
                                            backgroundColor: `${boss.accentColor}18`,
                                        }}
                                    >
                                        {boss.phase}
                                    </span>
                                    <p className="font-head font-black text-xl tracking-widest uppercase">{boss.name}</p>
                                </div>

                                <div
                                    className={[
                                        "w-28 h-28 mx-auto mb-3 border-2 border-black rounded bg-muted",
                                        "flex items-center justify-center overflow-hidden transition-all duration-150",
                                        bossHurt ? "scale-110" : "",
                                    ].join(' ')}
                                    style={bossHurt ? { filter: 'brightness(3) saturate(0)' } : {}}
                                >
                                    <img
                                        src={boss.imageUrl}
                                        alt={boss.name}
                                        className={`w-full h-full object-cover transition-opacity duration-200 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
                                        onLoad={() => setImgLoaded(true)}
                                        onError={(e) => { e.target.style.display = 'none'; }}
                                    />
                                    {!imgLoaded && <span className="text-4xl absolute">💀</span>}
                                </div>

                                <HpBar label="Boss HP" current={bossHp}   max={boss.hp} color="#cc2200" />
                                <HpBar label="Your HP" current={playerHp} max={100}     color="#22aa44" />

                                <p
                                    className="text-center text-sm font-head font-bold tracking-wide mt-2 min-h-[1.5em]"
                                    style={{ color: boss.accentColor || 'var(--color-primary)' }}
                                >
                                    {battleMsg || 'Press START BATTLE to enter the arena 💀'}
                                </p>
                            </div>

                            {/* Question + answers */}
                            {phase === 'battle' && currentQ && (
                                <div className="space-y-2">
                                    <div
                                        className="border-2 rounded p-3 bg-background"
                                        style={{ borderColor: boss.accentColor || 'var(--color-primary)' }}
                                    >
                                        <p className="text-sm font-sans text-foreground leading-relaxed">
                                            ❓ {currentQ.question}
                                        </p>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        {opts.map((opt, i) => {
                                            const isSelected = picked?.idx === i;
                                            const isCorrect  = picked !== null && opt === currentQ.answer;
                                            const isWrong    = isSelected && !picked.correct;
                                            return (
                                                <button
                                                    key={i}
                                                    onClick={() => pick(i, opt)}
                                                    disabled={picked !== null}
                                                    className={[
                                                        "border-2 rounded px-3 py-3 text-sm font-sans text-left transition-all disabled:cursor-default",
                                                        isCorrect ? "border-green-600 bg-green-50 dark:bg-green-950 text-green-800 dark:text-green-300"
                                                            : isWrong ? "border-destructive bg-red-50 dark:bg-red-950 text-destructive"
                                                                : "border-black bg-background hover:bg-muted hover:translate-x-[1px] hover:translate-y-[1px] cursor-pointer",
                                                    ].join(' ')}
                                                >
                                                    {opt}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Result */}
                            {phase === 'result' && (
                                <div className="border-2 border-black rounded p-5 text-center bg-muted space-y-2">
                                    <p className={`font-head font-black text-3xl tracking-widest uppercase ${won ? 'text-primary' : 'text-destructive'}`}>
                                        {won ? 'BOSS COOKED 🔥' : 'L + RATIO 💀'}
                                    </p>
                                    <p className="text-sm font-sans text-muted-foreground">
                                        {won
                                            ? `Final Aura: ${aura} · W rizz fr fr`
                                            : `${boss.name} cooked you · Final Aura: ${aura}`}
                                    </p>
                                    <div className="flex gap-2 pt-2">
                                        <Button onClick={startGame} className="flex-1 justify-center">
                                            Try Again
                                        </Button>
                                        <Button
                                            onClick={() => { activeRef.current = false; setPhase('select'); }}
                                            className="flex-1 justify-center"
                                        >
                                            Change Boss
                                        </Button>
                                    </div>
                                    <Button
                                        onClick={() => { activeRef.current = false; onClose(); }}
                                        className="w-full justify-center"
                                    >
                                        Exit
                                    </Button>
                                </div>
                            )}

                            {/* Start / Change */}
                            {phase === 'idle' && (
                                <div className="flex gap-2">
                                    <Button
                                        onClick={() => setPhase('select')}
                                        className="flex-shrink-0 justify-center"
                                    >
                                        Change
                                    </Button>
                                    <Button onClick={startGame} className="flex-1 justify-center gap-2">
                                        <Skull className="w-4 h-4" /> Start Battle
                                    </Button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </Dialog.Content>
        </Dialog>
    );
}