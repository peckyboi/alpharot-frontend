const STYLES = `
    @keyframes bb-spin {
        to { transform: rotate(360deg); }
    }
    @keyframes bb-aura-pulse {
        0%, 100% { opacity: 0.5; transform: scale(1); }
        50%       { opacity: 1;   transform: scale(1.15); }
    }
    @keyframes bb-spark-flash {
        0%, 100% { opacity: 0; }
        20%       { opacity: 1; }
        70%       { opacity: 0.5; }
        90%       { opacity: 0; }
    }
    @keyframes bb-skull-bounce {
        from { transform: translateY(0px); }
        to   { transform: translateY(-3px); }
    }
    @keyframes bb-idle-shake {
        0%,  91%, 100% { transform: rotate(0deg); }
        93%            { transform: rotate(-5deg); }
        95%            { transform: rotate(5deg); }
        97%            { transform: rotate(-3deg); }
        99%            { transform: rotate(3deg); }
    }
    @keyframes bb-hover-shake {
        0%   { transform: translate(-1px,-1px) rotate(-1deg); }
        25%  { transform: translate(1px,-1px)  rotate(1deg); }
        50%  { transform: translate(-1px,1px)  rotate(0deg); }
        75%  { transform: translate(1px,1px)   rotate(-1deg); }
        100% { transform: translate(0,0)       rotate(1deg); }
    }
    @keyframes bb-float {
        0%,100% { opacity: 0; transform: translateY(0px); }
        30%     { opacity: 0.8; }
        60%     { opacity: 0.5; transform: translateY(-10px); }
        90%     { opacity: 0; }
    }
    .bb-wrap {
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 30;
        width: 78px;
        height: 78px;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .bb-aura {
        position: absolute;
        inset: -14px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(255,80,0,0.4) 0%, transparent 70%);
        animation: bb-aura-pulse 1.5s ease-in-out infinite;
        pointer-events: none;
    }
    .bb-btn {
        position: relative;
        width: 68px;
        height: 68px;
        border-radius: 50%;
        background: #000;
        border: none;
        cursor: pointer;
        outline: none;
        -webkit-tap-highlight-color: transparent;
        animation: bb-idle-shake 4s ease-in-out infinite;
    }
    .bb-btn:hover {
        animation: bb-hover-shake 0.08s linear infinite;
    }
    .bb-btn:active {
        transform: scale(0.92);
    }
    .bb-ring {
        position: absolute;
        inset: -5px;
        border-radius: 50%;
        background: conic-gradient(#ff4500, #ff8c00, #ffd700, #ff6a00, #ff4500, #ff8c00, #ff4500);
        animation: bb-spin 1.6s linear infinite;
        z-index: 0;
    }
    .bb-btn:hover .bb-ring {
        animation-duration: 0.5s;
    }
    .bb-ring-mask {
        position: absolute;
        inset: 3px;
        border-radius: 50%;
        background: #000;
        z-index: 1;
    }
    .bb-inner {
        position: relative;
        z-index: 2;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        gap: 1px;
        user-select: none;
    }
    .bb-skull {
        font-size: 21px;
        line-height: 1;
        filter: drop-shadow(0 0 6px rgba(255,90,0,0.9));
        animation: bb-skull-bounce 0.75s ease-in-out infinite alternate;
        display: block;
    }
    .bb-btn:hover .bb-skull {
        animation: bb-spin 0.45s linear infinite;
        font-size: 25px;
    }
    .bb-label-top {
        font-family: ui-monospace, monospace;
        font-size: 7px;
        font-weight: 900;
        letter-spacing: 2.5px;
        color: #ff6a00;
        line-height: 1;
        text-shadow: 0 0 8px rgba(255,90,0,0.9);
        text-transform: uppercase;
    }
    .bb-label-bot {
        font-family: ui-monospace, monospace;
        font-size: 7px;
        font-weight: 900;
        letter-spacing: 2.5px;
        color: #fff;
        line-height: 1;
        text-shadow: 0 0 6px rgba(255,255,255,0.6);
        text-transform: uppercase;
    }
    .bb-spark {
        position: absolute;
        width: 3px;
        height: 13px;
        background: #ffd700;
        border-radius: 2px;
        z-index: 3;
        animation: bb-spark-flash 1.4s ease-in-out infinite;
        pointer-events: none;
    }
    .bb-btn:hover .bb-spark { background: #ff4500; animation-duration: 0.35s; }
    .bb-s1 { top: -16px;    left: 50%;  transform: translateX(-50%);                animation-delay: 0s;    }
    .bb-s2 { top: 10%;      right: -14px; transform: rotate(70deg);                 animation-delay: 0.23s; }
    .bb-s3 { bottom: 10%;   right: -14px; transform: rotate(120deg);                animation-delay: 0.46s; }
    .bb-s4 { bottom: -16px; left: 50%;  transform: translateX(-50%) rotate(180deg); animation-delay: 0.7s;  }
    .bb-s5 { bottom: 10%;   left: -14px; transform: rotate(240deg);                 animation-delay: 0.93s; }
    .bb-s6 { top: 10%;      left: -14px; transform: rotate(290deg);                 animation-delay: 1.15s; }
    .bb-floater {
        position: absolute;
        font-family: ui-monospace, monospace;
        font-size: 9px;
        font-weight: 700;
        color: rgba(255,100,0,0.7);
        letter-spacing: 1px;
        text-transform: uppercase;
        pointer-events: none;
        white-space: nowrap;
        animation: bb-float 3s ease-in-out infinite;
    }
    .bb-f1 { bottom: 100%; left: 50%; transform: translateX(-50%); animation-delay: 0s;    margin-bottom: 6px; }
    .bb-f2 { top: 50%;     left: 100%; animation-delay: 0.75s; margin-left: 8px; }
    .bb-f3 { top: 100%;    left: 50%; transform: translateX(-50%); animation-delay: 1.5s;  margin-top: 6px;  }
    .bb-f4 { top: 50%;     right: 100%; animation-delay: 2.25s; margin-right: 8px; }
`;

export default function BossBattleButton({ onClick }) {
    return (
        <>
            <style>{STYLES}</style>
            <div className="bb-wrap">
                <div className="bb-aura" />
                <span className="bb-floater bb-f1">no cap 🔥</span>
                <span className="bb-floater bb-f2">rizz</span>
                <span className="bb-floater bb-f3">skibidi 💀</span>
                <span className="bb-floater bb-f4">W?</span>
                <button
                    onClick={onClick}
                    aria-label="Open Boss Battle minigame"
                    className="bb-btn"
                >
                    <div className="bb-ring" />
                    <div className="bb-ring-mask" />
                    <div className="bb-spark bb-s1" />
                    <div className="bb-spark bb-s2" />
                    <div className="bb-spark bb-s3" />
                    <div className="bb-spark bb-s4" />
                    <div className="bb-spark bb-s5" />
                    <div className="bb-spark bb-s6" />
                    <div className="bb-inner">
                        <span className="bb-skull">💀</span>
                        <span className="bb-label-top">BOSS</span>
                        <span className="bb-label-bot">BATTLE</span>
                    </div>
                </button>
            </div>
        </>
    );
}