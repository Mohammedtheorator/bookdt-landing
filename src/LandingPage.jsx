import { useEffect, useRef, useState } from 'react';
import VennIcon from './VennIcon';
import { EVENTS, track } from './analytics/index.js';

const CORAL = '#FF6B5B';
const PLUM = '#6B3FA0';
const BUTTER = '#FFD23F';
const INK = '#0F1020';
const CREAM = '#FAF8F5';

// New visitors get the iPhone app from the App Store. No country in the link:
// Apple opens each visitor's own store.
const APP_STORE_URL = 'https://apps.apple.com/app/bookdt/id6831267885';

// Every Get the app button says where it was tapped (a key event).
const getClicked = (location) => () =>
    track(EVENTS.appStoreClicked, { page: 'landing', location }, { leaving: true });
// Visitors who aren't on an iPhone get in touch here.
const ANDROID_MAILTO = 'mailto:support@bookdt.app?subject=bookdt%20for%20Android';
// Standalone public privacy policy (GitHub Pages). It must match the OAuth consent screen.
const PRIVACY_URL = 'https://privacy.bookdt.app';
const TERMS_URL = 'https://privacy.bookdt.app/terms';

// ── Timezone clock card ──────────────────────────────────────────────────────
function TZCard({ city, emoji, offsetHours }) {
    const [time, setTime] = useState('');
    const [hour, setHour] = useState(12);
    useEffect(() => {
        const tick = () => {
            const now = new Date();
            const utc = now.getTime() + now.getTimezoneOffset() * 60000;
            const local = new Date(utc + offsetHours * 3600000);
            setTime(local.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
            setHour(local.getHours());
        };
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, [offsetHours]);

    const isDay = hour >= 7 && hour < 19;

    return (
        <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: 14, padding: '16px 20px', textAlign: 'center', minWidth: 110 }}>
            <div style={{ fontSize: 24 }}>{emoji}</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: INK, marginTop: 6 }}>{city}</div>
            <div style={{ fontFamily: 'Fraunces, serif', fontSize: 20, fontWeight: 700, color: PLUM, marginTop: 4, lineHeight: 1.1 }}>{time}</div>
            <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 6 }}>{isDay ? '☀️ Daytime' : '🌙 Night'}</div>
        </div>
    );
}

// ── Chat demo ────────────────────────────────────────────────────────────────
const CHAT_MSGS = [
    { user: 'Maya', time: '2:14PM', text: "wait when r we doing dinner??" },
    { user: 'Jay',  time: '2:16PM', text: "i'm free friday or saturday" },
    { user: 'Lina', time: '2:18PM', text: "friday works! wait no actually i have a thing" },
    { user: 'Maya', time: '2:19PM', text: "what about next week?" },
    { user: 'Kai',  time: '2:23PM', text: "i can do tues or wed after 6" },
    { user: 'Jay',  time: '2:25PM', text: "wait what timezone are you in again" },
    { user: 'Lina', time: '2:31PM', text: "can someone just pick a day lol" },
];
const NAME_COLORS = { Maya: '#FF6B5B', Jay: '#8B65C0', Lina: '#4A9EE5', Kai: '#34B87A' };

function ChatDemo() {
    const [visible, setVisible] = useState(0);
    useEffect(() => {
        if (visible >= CHAT_MSGS.length) return;
        const id = setTimeout(() => setVisible(v => v + 1), 650);
        return () => clearTimeout(id);
    }, [visible]);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {CHAT_MSGS.slice(0, visible).map((m, i) => (
                <div key={i} style={{ animation: 'fadeUp 0.3s ease' }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 2 }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: NAME_COLORS[m.user] }}>{m.user}</span>
                        <span style={{ fontSize: 10, color: '#6b7280' }}>{m.time}</span>
                    </div>
                    <div style={{ fontSize: 13, color: '#e5e7eb', lineHeight: 1.4 }}>{m.text}</div>
                </div>
            ))}
            {visible >= CHAT_MSGS.length && (
                <div style={{ textAlign: 'center', marginTop: 12, fontFamily: 'Fraunces, serif', fontStyle: 'italic', color: BUTTER, fontSize: 15, animation: 'fadeUp 0.4s ease' }}>
                    sound familiar?
                </div>
            )}
        </div>
    );
}

// ── Booking demo ─────────────────────────────────────────────────────────────
// The real v2 flow, in the app's own words: cleo picks bayo on Friends, Find a
// time, picks a free time, names the plan in the Book sheet, sees "Bookdt!",
// then bayo gets the invite on Plans and accepts. Handles only, like the app.
const LABEL_STYLE = { fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 };
// Brand blend (the Plum + Butter overlap in the logo): the app's Confirmed pill and toast.
const OLIVE = '#7BA05B';
const MUTED = '#9ca3af';
const LINE = '#2a2b40';

const DEMO_STEPS = [
    { who: "cleo's phone", label: 'Pick a friend', ms: 2600 },
    { who: "cleo's phone", label: 'Find a time', ms: 2800 },
    { who: "cleo's phone", label: 'Pick a free time', ms: 2800 },
    { who: "cleo's phone", label: 'Name the plan', ms: 4200 },
    { who: "cleo's phone", label: 'Bookdt!', ms: 3200 },
    { who: "bayo's phone", label: 'The invite', ms: 3200 },
    { who: "bayo's phone", label: 'bayo accepts', ms: 4000 },
];

const SLOTS = [
    { day: 'Thu, May 28', you: '7:30 PM Boston', bayo: '6:30 PM Chicago' },
    { day: 'Fri, May 29', you: '8:00 PM Boston', bayo: '7:00 PM Chicago' },
    { day: 'Sat, May 30', you: '12:00 PM Boston', bayo: '11:00 AM Chicago' },
];

function ScreenTitle({ children, sub }) {
    return (
        <div style={{ marginBottom: 12 }}>
            <div style={{ fontFamily: 'Fraunces, serif', fontSize: 20, fontWeight: 700, color: 'white', lineHeight: 1.2 }}>{children}</div>
            {sub && <div style={{ fontSize: 13, color: '#e5e7eb', marginTop: 2 }}>{sub}</div>}
        </div>
    );
}

function SectionTitle({ children }) {
    return <div style={{ fontSize: 13, fontWeight: 700, color: 'white', margin: '4px 0 8px' }}>{children}</div>;
}

// The app's buttons: Coral with Ink text, or an outline. "tapped" rings it, as a finger would.
function DemoButton({ label, primary = false, tapped = false, full = false }) {
    return (
        <div style={{
            display: full ? 'block' : 'inline-block', textAlign: 'center',
            padding: '8px 14px', borderRadius: 10, fontSize: 12, fontWeight: 700,
            background: primary ? CORAL : 'transparent',
            color: primary ? INK : 'white',
            border: primary ? `1px solid ${CORAL}` : '1px solid rgba(255,255,255,0.25)',
            boxShadow: tapped ? `0 0 0 3px ${BUTTER}66` : 'none',
            transition: 'box-shadow 0.3s',
        }}>{label}</div>
    );
}

function Pill({ label }) {
    const bg = label === 'Confirmed' ? OLIVE : BUTTER;
    return <span style={{ alignSelf: 'flex-start', background: bg, color: INK, fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 100 }}>{label}</span>;
}

// The Friends tab's line under a handle: "Chicago · 2 mutual friends".
const FRIENDS = [
    { handle: 'bayo', meta: 'Chicago · 2 mutual friends' },
    { handle: 'dev', meta: 'Lagos · 1 mutual friend' },
    { handle: 'sam', meta: 'Boston' },
];

// Initials, as the app shows a friend without a photo.
const AVATAR_COLORS = { cleo: [PLUM, 'white'], bayo: [CORAL, INK], dev: [BUTTER, INK], sam: ['#8B65C0', 'white'] };

function Avatar({ handle }) {
    const [bg, fg] = AVATAR_COLORS[handle];
    return (
        <span style={{ width: 22, height: 22, borderRadius: '50%', background: bg, color: fg, fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            {handle[0].toUpperCase()}
        </span>
    );
}

const CARD_STYLE = { background: 'rgba(255,255,255,0.03)', border: `1px solid ${LINE}`, borderRadius: 12, padding: '10px 12px' };

function SlotCard({ slot, selected }) {
    return (
        <div style={{ ...CARD_STYLE, display: 'flex', alignItems: 'center', gap: 10, background: selected ? `${PLUM}18` : CARD_STYLE.background, border: `1.5px solid ${selected ? PLUM : LINE}` }}>
            <div style={{ flex: 1, fontSize: 12, lineHeight: 1.5 }}>
                <div style={{ fontWeight: 700, color: 'white' }}>{slot.day}</div>
                <div><span style={{ color: '#e5e7eb' }}>{slot.you}</span> <span style={{ color: MUTED }}>You</span></div>
                <div><span style={{ color: '#e5e7eb' }}>{slot.bayo}</span> <span style={{ color: MUTED }}>bayo</span></div>
            </div>
            <span style={{
                width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
                border: `2px solid ${selected ? OLIVE : '#4a5568'}`, background: selected ? OLIVE : 'transparent',
                color: INK, fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>{selected ? '✓' : ''}</span>
        </div>
    );
}

// A plan on the Plans tab: title, status, your time then theirs, who's coming.
function PlanCardMock({ title, pill, mine, theirs, people, children }) {
    return (
        <div style={{ ...CARD_STYLE, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'white' }}>{title}</div>
            <Pill label={pill} />
            <div style={{ fontSize: 12, lineHeight: 1.5 }}>
                <div style={{ color: '#e5e7eb' }}>{mine}</div>
                <div style={{ color: MUTED }}>{theirs}</div>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                {people.map(p => (
                    <span key={p.handle} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#e5e7eb' }}>
                        <Avatar handle={p.handle} />
                        {p.you ? 'You' : p.handle}
                        {p.host && <span style={{ fontSize: 10, fontWeight: 700, color: '#8B65C0' }}>Host</span>}
                    </span>
                ))}
            </div>
            {children && <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>{children}</div>}
        </div>
    );
}

function FindATimeTop() {
    return (
        <>
            <ScreenTitle sub="with bayo">Find a time</ScreenTitle>
            <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
                {['30 min', '1 hr', '1.5 hr', '2 hr'].map(d => (
                    <div key={d} style={{
                        padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
                        background: d === '1 hr' ? PLUM : 'rgba(255,255,255,0.05)',
                        color: d === '1 hr' ? 'white' : MUTED,
                        border: `1px solid ${d === '1 hr' ? PLUM : LINE}`,
                    }}>{d}</div>
                ))}
            </div>
            <SectionTitle>Suggested times</SectionTitle>
        </>
    );
}

function DemoStep({ step }) {
    switch (step) {
        case 0:
            return (
                <>
                    <ScreenTitle>Friends</ScreenTitle>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {FRIENDS.map(f => (
                            <div key={f.handle} style={{ ...CARD_STYLE, display: 'flex', alignItems: 'center', gap: 10, opacity: f.handle === 'bayo' ? 1 : 0.55 }}>
                                <Avatar handle={f.handle} />
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontSize: 13, fontWeight: 700, color: 'white' }}>{f.handle}</div>
                                    <div style={{ fontSize: 11, color: MUTED }}>{f.meta}</div>
                                </div>
                                <DemoButton label="Find a time" primary tapped={f.handle === 'bayo'} />
                            </div>
                        ))}
                    </div>
                </>
            );
        case 1:
        case 2: {
            const picked = step === 2;
            return (
                <>
                    <FindATimeTop />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {SLOTS.map((s, i) => <SlotCard key={s.day} slot={s} selected={picked && i === 1} />)}
                    </div>
                    <div style={{ borderTop: `1px solid ${LINE}`, marginTop: 12, paddingTop: 10 }}>
                        {picked && <div style={{ fontSize: 11, color: '#e5e7eb', marginBottom: 8 }}>Fri, May 29 · 8:00 PM Boston · 7:00 PM Chicago</div>}
                        <div style={{ opacity: picked ? 1 : 0.45 }}>
                            <DemoButton label={picked ? 'Book Fri 8 PM' : 'Book'} primary full tapped={picked} />
                        </div>
                    </div>
                </>
            );
        }
        case 3:
            return (
                <div style={{ background: INK, border: `1px solid ${LINE}`, borderRadius: 16, padding: 14 }}>
                    <div style={{ fontSize: 16, fontWeight: 700, color: 'white', marginBottom: 8 }}>Book this time?</div>
                    <div style={{ fontSize: 12, lineHeight: 1.5, marginBottom: 12 }}>
                        <div style={{ fontWeight: 700, color: 'white' }}>Fri, May 29</div>
                        <div style={{ color: '#e5e7eb' }}>You: 8:00 PM Boston</div>
                        <div style={{ color: '#e5e7eb' }}>bayo: 7:00 PM Chicago</div>
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: MUTED, marginBottom: 4 }}>What's the plan? (optional)</div>
                    <div style={{ border: `1px solid ${PLUM}`, borderRadius: 8, padding: '7px 10px', fontSize: 13, color: 'white' }}>
                        Dinner<span style={{ color: CORAL, animation: 'demoCaret 1s steps(1) infinite' }}>|</span>
                    </div>
                    <div style={{ fontSize: 11, color: MUTED, margin: '4px 0 10px' }}>It'll be called “Dinner with bayo”.</div>
                    <div style={{ fontSize: 11, color: '#e5e7eb', lineHeight: 1.5, marginBottom: 12 }}>
                        When bayo accepts, this goes on your Google Calendar with bayo invited, and bayo gets an email invite from Google.
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <DemoButton label="Book" primary full tapped />
                        <DemoButton label="Not now" full />
                    </div>
                </div>
            );
        case 4:
            return (
                <>
                    <ScreenTitle>Plans</ScreenTitle>
                    <div style={{ background: OLIVE, color: INK, fontSize: 13, fontWeight: 700, borderRadius: 10, padding: '10px 12px', marginBottom: 14 }}>
                        Bookdt! It's waiting on their answer.
                    </div>
                    <SectionTitle>Upcoming</SectionTitle>
                    <PlanCardMock
                        title="Dinner with bayo"
                        pill="Waiting"
                        mine="Fri, May 29 · 8:00 PM Boston"
                        theirs="7:00 PM Chicago for bayo"
                        people={[{ handle: 'cleo', you: true, host: true }, { handle: 'bayo' }]}
                    />
                </>
            );
        case 5:
        case 6: {
            const accepted = step === 6;
            return (
                <>
                    <ScreenTitle>Plans</ScreenTitle>
                    <SectionTitle>{accepted ? 'Upcoming' : 'Waiting on you'}</SectionTitle>
                    <PlanCardMock
                        title="Dinner with cleo"
                        pill={accepted ? 'Confirmed' : 'Waiting'}
                        mine="Fri, May 29 · 7:00 PM Chicago"
                        theirs="8:00 PM Boston for cleo"
                        people={[{ handle: 'cleo', host: true }, { handle: 'bayo', you: true }]}
                    >
                        {!accepted && (
                            <>
                                <DemoButton label="Accept" primary tapped />
                                <DemoButton label="Decline" />
                            </>
                        )}
                    </PlanCardMock>
                </>
            );
        }
        default:
            return null;
    }
}

function BookingDemo() {
    const [step, setStep] = useState(0);
    const [auto, setAuto] = useState(true);

    useEffect(() => {
        // Plays on its own unless the visitor asked for less motion or picked a step.
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) setAuto(false);
    }, []);

    useEffect(() => {
        if (!auto) return;
        const id = setTimeout(() => setStep(s => (s + 1) % DEMO_STEPS.length), DEMO_STEPS[step].ms);
        return () => clearTimeout(id);
    }, [step, auto]);

    const current = DEMO_STEPS[step];
    return (
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 548 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <div style={{ ...LABEL_STYLE, color: '#8B65C0' }}>{step + 1}. {current.label}</div>
                <div style={{ ...LABEL_STYLE, color: '#6b7280', letterSpacing: 0.5 }}>{current.who}</div>
            </div>
            <div key={step} aria-live="polite" style={{ flex: 1, animation: 'fadeUp 0.3s ease' }}>
                <DemoStep step={step} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 2, marginTop: 12 }}>
                {DEMO_STEPS.map((s, i) => (
                    <button
                        key={s.label}
                        type="button"
                        aria-label={`Step ${i + 1}: ${s.label}`}
                        aria-current={i === step ? 'step' : undefined}
                        onClick={() => { setAuto(false); setStep(i); }}
                        style={{ background: 'none', border: 'none', padding: 6, cursor: 'pointer', display: 'flex' }}
                    >
                        <span style={{ width: i === step ? 18 : 6, height: 6, borderRadius: 3, background: i === step ? CORAL : '#4a5568', transition: 'width 0.3s' }} />
                    </button>
                ))}
            </div>
        </div>
    );
}

// ── Feature card SVG icons ────────────────────────────────────────────────────
const IconShield = () => (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 3L6 9v10c0 8.5 5.9 16.4 14 18.8C28.1 35.4 34 27.5 34 19V9L20 3z" fill={PLUM} />
        <path d="M15 20l3.5 3.5L26 16" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
);

const IconCalendarSync = () => (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="4" y="8" width="26" height="24" rx="3" fill={CORAL} />
        <rect x="4" y="8" width="26" height="8" rx="3" fill="#d94f3e" />
        <rect x="11" y="4" width="3" height="7" rx="1.5" fill="white" />
        <rect x="20" y="4" width="3" height="7" rx="1.5" fill="white" />
        <rect x="8" y="20" width="5" height="4" rx="1" fill="white" opacity="0.7" />
        <rect x="15" y="20" width="5" height="4" rx="1" fill="white" opacity="0.7" />
        {/* Refresh arrow */}
        <circle cx="32" cy="28" r="7" fill="white" />
        <path d="M28.5 28a3.5 3.5 0 0 1 6.3-2.1" stroke={CORAL} strokeWidth="2" strokeLinecap="round" fill="none"/>
        <polygon points="35.5,24.5 37,27.5 33.5,27" fill={CORAL} />
    </svg>
);

const IconClockCheck = () => (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="20" cy="20" r="16" fill={PLUM} />
        <circle cx="20" cy="20" r="1.5" fill="white" />
        <line x1="20" y1="20" x2="20" y2="10" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="20" y1="20" x2="27" y2="24" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="30" cy="10" r="7" fill="#FFD23F" />
        <path d="M27 10l2 2.5 4-4" stroke={PLUM} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    </svg>
);

const IconGlobe = () => (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="20" cy="20" r="16" fill={CORAL} />
        <ellipse cx="20" cy="20" rx="7" ry="16" stroke="white" strokeWidth="1.5" fill="none" opacity="0.6" />
        <line x1="4" y1="20" x2="36" y2="20" stroke="white" strokeWidth="1.5" opacity="0.6" />
        <line x1="6" y1="13" x2="34" y2="13" stroke="white" strokeWidth="1.5" opacity="0.6" />
        <line x1="6" y1="27" x2="34" y2="27" stroke="white" strokeWidth="1.5" opacity="0.6" />
        <circle cx="20" cy="4" r="2" fill="white" opacity="0.8" />
        <circle cx="20" cy="36" r="2" fill="white" opacity="0.8" />
    </svg>
);

const IconBolt = () => (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <polygon points="22,4 10,22 20,22 18,36 30,18 20,18" fill={BUTTER} />
    </svg>
);

const IconChatSparkle = () => (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M6 8h24a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H14l-6 5V11a3 3 0 0 1 3-3z" fill={PLUM} />
        <circle cx="31" cy="9" r="2" fill={BUTTER} />
        <circle cx="36" cy="5" r="1.5" fill={BUTTER} />
        <circle cx="34" cy="14" r="1" fill={BUTTER} />
        <rect x="11" y="16" width="14" height="2" rx="1" fill="white" opacity="0.7" />
        <rect x="11" y="20" width="9" height="2" rx="1" fill="white" opacity="0.5" />
    </svg>
);

const FEATURE_CARDS = [
    { icon: <IconShield />, title: 'Private by default', desc: "Friends see when you're free, never your event details. Your calendar stays yours." },
    { icon: <IconCalendarSync />, title: 'Calendar sync', desc: "Connect Google Calendar and Bookdt knows when you're free. Always current, zero manual work." },
    { icon: <IconClockCheck />, title: 'Find time', desc: "Bookdt layers your calendars and shows the times that work for everyone. No back-and-forth." },
    { icon: <IconGlobe />, title: 'Timezone-aware', desc: "Friends in different cities? Everyone sees availability in their own local time. No mental math." },
    { icon: <IconBolt />, title: 'One-tap booking', desc: "Pick a time and name the plan. When friends accept, it goes on your Google Calendar, and each of them gets an invite from Google." },
    { icon: <IconChatSparkle />, title: 'Plans in your chats', desc: "Message a friend or a group, then find a time right from the chat. The plan shows up there for everyone to answer." },
];

// ── Fade-in hook ─────────────────────────────────────────────────────────────
function useFadeIn() {
    const ref = useRef(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const obs = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                el.style.opacity = '1';
                el.style.transform = 'translateY(0)';
                obs.disconnect();
            }
        }, { threshold: 0.1 });
        obs.observe(el);
        return () => obs.disconnect();
    }, []);
    return ref;
}

function FadeSection({ children, style = {} }) {
    const ref = useFadeIn();
    return (
        <div ref={ref} style={{ opacity: 0, transform: 'translateY(32px)', transition: 'opacity 0.6s ease, transform 0.6s ease', ...style }}>
            {children}
        </div>
    );
}

// VennIcon is imported from ./VennIcon

// ── App note (under the Get the app buttons) ──────────────────────────────────────
const NOTE_LINK_STYLE = { color: 'rgba(255,255,255,0.75)', textDecoration: 'underline', textUnderlineOffset: 3 };

function AppNote({ style = {} }) {
    return (
        <div style={{ fontFamily: 'DM Sans, sans-serif', color: '#9ca3af', fontSize: 14, lineHeight: 1.6, ...style }}>
            <p style={{ margin: 0 }}>Free on the App Store for iPhone. Android coming soon.</p>
            <p style={{ margin: 0 }}>
                Not on an iPhone? Email us at <a href={ANDROID_MAILTO} style={NOTE_LINK_STYLE}>support@bookdt.app</a>
            </p>
        </div>
    );
}

function NavLogo() {
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <VennIcon size={34} />
            <span style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 22, color: '#F5F0E8', letterSpacing: '-0.5px' }}>bookdt</span>
        </div>
    );
}

function FooterLogo() {
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
            <VennIcon size={32} />
            <span style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 18, color: INK }}>bookdt</span>
        </div>
    );
}

// ── Nav ──────────────────────────────────────────────────────────────────────
function Nav() {
    const [scrolled, setScrolled] = useState(false);
    useEffect(() => {
        const fn = () => setScrolled(window.scrollY > 40);
        window.addEventListener('scroll', fn);
        return () => window.removeEventListener('scroll', fn);
    }, []);

    return (
        <nav style={{
            position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
            background: scrolled ? 'rgba(15,16,32,0.9)' : 'transparent',
            backdropFilter: scrolled ? 'blur(12px)' : 'none',
            transition: 'background 0.3s, backdrop-filter 0.3s',
            padding: '0 24px',
            height: 60,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
            <NavLogo />
            <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                <a href="#features" className="nav-features" style={{ color: 'rgba(255,255,255,0.75)', fontSize: 14, textDecoration: 'none', fontFamily: 'DM Sans, sans-serif' }}>Features</a>
                <a href={PRIVACY_URL} className="nav-privacy" style={{ color: 'rgba(255,255,255,0.75)', fontSize: 14, textDecoration: 'none', fontFamily: 'DM Sans, sans-serif' }}>Privacy</a>
                <a href={APP_STORE_URL} onClick={getClicked('nav')} style={{
                    background: CORAL, color: 'white', fontFamily: 'DM Sans, sans-serif',
                    fontSize: 14, fontWeight: 600, padding: '8px 18px', borderRadius: 100,
                    textDecoration: 'none', transition: 'opacity 0.2s', whiteSpace: 'nowrap',
                }}>Get the app</a>
            </div>
        </nav>
    );
}

// ── Main ─────────────────────────────────────────────────────────────────────
export default function LandingPage() {
    return (
        <div style={{ fontFamily: 'DM Sans, sans-serif', color: INK, overflowX: 'hidden' }}>
            <style>{`
                @keyframes fadeUp { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
                @keyframes demoCaret { 50% { opacity: 0; } }
                * { box-sizing: border-box; }
                html { scroll-behavior: smooth; }
                a:hover { opacity: 0.85; }
                /* Narrow phones: the Get the app button keeps its one line. Privacy is in the footer too. */
                @media (max-width: 480px) { .nav-features { display: none; } }
                @media (max-width: 359px) { .nav-privacy { display: none; } }
            `}</style>

            <Nav />

            {/* ── HERO ──────────────────────────────────────────────────── */}
            <section style={{ background: INK, minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 24px 60px', textAlign: 'center' }}>
                <div style={{ background: `${BUTTER}22`, border: `1px solid ${BUTTER}55`, borderRadius: 100, padding: '6px 16px', display: 'inline-block', marginBottom: 24 }}>
                    <span style={{ fontFamily: 'Fraunces, serif', color: BUTTER, fontSize: 13, fontWeight: 600 }}>The group chat can't do this</span>
                </div>
                <h1 style={{ fontFamily: 'Fraunces, serif', fontWeight: 900, fontSize: 'clamp(36px, 6vw, 72px)', color: 'white', maxWidth: 760, lineHeight: 1.1, margin: '0 auto 24px' }}>
                    Stop asking{' '}
                    <em style={{ color: CORAL, fontStyle: 'italic' }}>"when're we hanging out?"</em>
                </h1>
                <p style={{ fontFamily: 'DM Sans, sans-serif', color: '#9ca3af', fontSize: 'clamp(16px, 2vw, 20px)', maxWidth: 520, margin: '0 auto 40px', lineHeight: 1.6 }}>
                    Bookdt is a calendar for your groupchat. Easily find time and make plans in a few taps.
                </p>
                <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 20 }}>
                    <a href={APP_STORE_URL} onClick={getClicked('hero')} style={{ background: CORAL, color: 'white', fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 16, padding: '14px 32px', borderRadius: 100, textDecoration: 'none' }}>
                        Get the iPhone app
                    </a>
                    <a href="#how-it-works" style={{ background: 'transparent', color: 'white', fontFamily: 'DM Sans, sans-serif', fontWeight: 600, fontSize: 16, padding: '14px 32px', borderRadius: 100, textDecoration: 'none', border: '1.5px solid rgba(255,255,255,0.25)' }}>
                        How it works
                    </a>
                </div>
                <AppNote style={{ marginBottom: 64 }} />

                {/* Comparison cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24, maxWidth: 860, width: '100%', textAlign: 'left', alignItems: 'start' }}>
                    <div style={{ background: '#1C1E38', borderRadius: 20, padding: 24, border: '1px solid #2a2b40' }}>
                        <div style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, color: '#6b7280', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16 }}>The old way</div>
                        <ChatDemo />
                    </div>
                    <div style={{ background: '#1C1E38', borderRadius: 20, padding: 24, border: '1px solid #2a2b40' }}>
                        <div style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 700, color: '#6b7280', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16 }}>The bookdt way</div>
                        <BookingDemo />
                    </div>
                </div>
            </section>

            {/* ── SOCIAL PROOF ─────────────────────────────────────────── */}
            <section style={{ background: CREAM, padding: '60px 24px', textAlign: 'center' }}>
                <FadeSection>
                    <p style={{ fontFamily: 'Fraunces, serif', fontStyle: 'italic', fontSize: 'clamp(20px, 3vw, 30px)', color: INK, maxWidth: 680, margin: '0 auto', lineHeight: 1.5 }}>
                        For the friends who keep saying <span style={{ color: CORAL }}>"we should hang out more"</span> and actually mean it.
                    </p>
                </FadeSection>
            </section>

            {/* ── FEATURES ─────────────────────────────────────────────── */}
            <section id="features" style={{ background: CREAM, padding: '80px 24px' }}>
                <FadeSection style={{ textAlign: 'center', marginBottom: 56 }}>
                    <h2 style={{ fontFamily: 'Fraunces, serif', fontWeight: 900, fontSize: 'clamp(28px, 4vw, 48px)', color: INK, marginBottom: 12 }}>
                        From <em style={{ color: CORAL, fontStyle: 'italic' }}>"we should"</em> to <em style={{ color: CORAL, fontStyle: 'italic' }}>"we did"</em>
                    </h2>
                    <p style={{ color: '#6b7280', fontSize: 18, maxWidth: 480, margin: '0 auto' }}>Bookdt handles the coordination so your group chat ideas actually happen.</p>
                </FadeSection>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20, maxWidth: 1000, margin: '0 auto' }}>
                    {FEATURE_CARDS.map((f, i) => (
                        <FadeSection key={i}>
                            <div style={{
                                background: 'white', borderRadius: 16, padding: 28,
                                border: '1px solid #e5e7eb', height: '100%',
                                transition: 'transform 0.2s, box-shadow 0.2s',
                                cursor: 'default',
                            }}
                                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 12px 32px rgba(0,0,0,0.08)'; }}
                                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}
                            >
                                <div style={{ marginBottom: 16 }}>{f.icon}</div>
                                <h3 style={{ fontFamily: 'Fraunces, serif', fontWeight: 700, fontSize: 20, color: INK, marginBottom: 8 }}>{f.title}</h3>
                                <p style={{ color: '#6b7280', fontSize: 15, lineHeight: 1.6 }}>{f.desc}</p>
                            </div>
                        </FadeSection>
                    ))}
                </div>
            </section>

            {/* ── HOW IT WORKS ─────────────────────────────────────────── */}
            <section id="how-it-works" style={{ background: '#F2EFEA', padding: '80px 24px' }}>
                <FadeSection style={{ textAlign: 'center', marginBottom: 56 }}>
                    <h2 style={{ fontFamily: 'Fraunces, serif', fontWeight: 900, fontSize: 'clamp(28px, 4vw, 48px)', color: INK, marginBottom: 12 }}>Three steps. That's it.</h2>
                </FadeSection>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 32, maxWidth: 800, margin: '0 auto' }}>
                    {[
                        { n: 1, title: 'Connect your calendar', desc: "Link Google Calendar so Bookdt always knows when you're free." },
                        { n: 2, title: 'Add your people', desc: "Find friends by username. They control what you see: just free or busy." },
                        { n: 3, title: 'Book something', desc: "Pick a time that works for everyone, name the plan and tap Book." },
                    ].map((s) => (
                        <FadeSection key={s.n} style={{ textAlign: 'center' }}>
                            <div style={{ width: 52, height: 52, borderRadius: '50%', background: PLUM, color: 'white', fontFamily: 'Fraunces, serif', fontWeight: 700, fontSize: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>{s.n}</div>
                            <h3 style={{ fontFamily: 'Fraunces, serif', fontWeight: 700, fontSize: 22, color: INK, marginBottom: 10 }}>{s.title}</h3>
                            <p style={{ color: '#6b7280', fontSize: 15, lineHeight: 1.6 }}>{s.desc}</p>
                        </FadeSection>
                    ))}
                </div>
            </section>

            {/* ── TIMEZONE ─────────────────────────────────────────────── */}
            <section style={{ background: CREAM, padding: '80px 24px' }}>
                <FadeSection style={{ textAlign: 'center', marginBottom: 48 }}>
                    <h2 style={{ fontFamily: 'Fraunces, serif', fontWeight: 900, fontSize: 'clamp(28px, 4vw, 48px)', color: INK, marginBottom: 16, maxWidth: 600, margin: '0 auto 16px' }}>Your friends aren't all in one timezone</h2>
                    <p style={{ color: '#6b7280', fontSize: 18, maxWidth: 520, margin: '0 auto' }}>Bookdt shows every time in your friend's local context so 3 PM here isn't an accidental midnight there.</p>
                </FadeSection>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'center' }}>
                    <TZCard city="Honolulu" emoji="🌺" offsetHours={-10} />
                    <TZCard city="Boston" emoji="🇺🇸" offsetHours={-4} />
                    <TZCard city="Lagos" emoji="🇳🇬" offsetHours={1} />
                    <TZCard city="Sydney" emoji="🇦🇺" offsetHours={10} />
                </div>
            </section>

            {/* ── CTA ──────────────────────────────────────────────────── */}
            <section style={{ background: INK, padding: '80px 24px', textAlign: 'center' }}>
                <FadeSection>
                    <h2 style={{ fontFamily: 'Fraunces, serif', fontWeight: 900, fontSize: 'clamp(28px, 4vw, 48px)', color: 'white', marginBottom: 16 }}>Stop planning. Start doing.</h2>
                    <p style={{ color: '#9ca3af', fontSize: 18, maxWidth: 460, margin: '0 auto 36px', lineHeight: 1.6 }}>The next hangout is one tap away. Your friends are waiting.</p>
                    <a href={APP_STORE_URL} onClick={getClicked('footer')} style={{ background: CORAL, color: 'white', fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 17, padding: '16px 40px', borderRadius: 100, textDecoration: 'none', display: 'inline-block' }}>
                        Get the iPhone app
                    </a>
                    <AppNote style={{ marginTop: 20 }} />
                </FadeSection>
            </section>

            {/* ── FOOTER ───────────────────────────────────────────────── */}
            <footer style={{ background: CREAM, padding: '32px 24px', textAlign: 'center', borderTop: '1px solid #e5e7eb' }}>
                <div style={{ marginBottom: 12 }}>
                    <FooterLogo />
                </div>
                <div style={{ display: 'flex', gap: 20, justifyContent: 'center', marginBottom: 16 }}>
                    <a href={PRIVACY_URL} style={{ color: '#6b7280', fontSize: 14, textDecoration: 'none' }}>Privacy</a>
                    <a href={TERMS_URL} style={{ color: '#6b7280', fontSize: 14, textDecoration: 'none' }}>Terms</a>
                    <a href="/support" style={{ color: '#6b7280', fontSize: 14, textDecoration: 'none' }}>Support</a>
                </div>
                <p style={{ color: '#9ca3af', fontSize: 13 }}>© 2026 Bookdt. All rights reserved.</p>
            </footer>
        </div>
    );
}
