<template>
    <div class="compare">
        <!-- 見本の画面（演出で、ほかの画面 → モニタールーム に切りかわる） -->
        <div class="stage" :class="'stage-' + screen">
            <header class="bar">
                <button type="button" class="back" @click="$router.push({ name: 'Home' })">← もどる</button>
                <h1>戻る演出くらべ</h1>
            </header>
            <p class="where">{{ screen === "other" ? "🌲 いまは「ほかの画面」" : "🖥 モニタールームに着いた" }}</p>

            <section class="panel">
                <div class="speeds">
                    <span>はやさ</span>
                    <button
                        v-for="item in speeds"
                        :key="item.label"
                        type="button"
                        :class="{ on: speed === item.value }"
                        @click="speed = item.value"
                    >{{ item.label }}</button>
                </div>

                <div class="effects">
                    <button
                        v-for="effect in effects"
                        :key="effect.id"
                        type="button"
                        class="effect"
                        :class="{ last: current && current.id === effect.id }"
                        @click="play(effect, $event)"
                    >
                        <span class="effect-name">{{ effect.name }}</span>
                        <span class="effect-note">{{ effect.note }}</span>
                    </button>
                </div>
            </section>
        </div>

        <!-- 演出（画面ぜんぶを覆う） -->
        <div
            v-if="phase !== 'idle'"
            :key="run"
            class="fx"
            :class="['fx-' + current.id, 'is-' + phase]"
            :style="vars"
            aria-hidden="true"
        >
            <i v-for="n in current.parts" :key="n" :style="partStyle(n)">{{ current.mark }}</i>
        </div>
    </div>
</template>

<script>
// ■「モニタールームに戻る」演出を、見くらべるための開発用ページ
// 本番の演出（utils/returnWarp.js と components/ReturnWarp.vue）は変えない。気に入ったものが決まったら、そちらに移す
const COVER_MS = 800; // 画面を覆いきるまで（本番と同じ）
const FADE_MS = 500;  // 覆いが消えるまで

const EFFECTS = [
    { id: "white", name: "① 白い光（いま）", note: "まんなかから白が広がる", parts: 0 },
    { id: "touch", name: "② 押した所から", note: "ボタンの場所から光が広がる", parts: 0 },
    { id: "rings", name: "③ 光の輪", note: "青い輪がつぎつぎ広がる", parts: 4 },
    { id: "door", name: "④ 扉", note: "左右からしまって、ひらく", parts: 2 },
    { id: "iris", name: "⑤ しぼり", note: "丸くしぼって暗くなる", parts: 1 },
    { id: "speed", name: "⑥ ワープ", note: "光の線が飛んでいく", parts: 48 },
    { id: "hex", name: "⑦ 六角タイル", note: "陣取りのマスで埋まる", parts: 80 },
    { id: "leaf", name: "⑧ 葉っぱ", note: "森の葉が舞って覆う", parts: 90, mark: "🍃" },
    { id: "wave", name: "⑨ 波", note: "水が下から満ちる", parts: 2 },
    { id: "tv", name: "⑩ モニター", note: "画面が消えて、つく", parts: 3 },
    { id: "firework", name: "⑪ 花火", note: "夜空に花火がひらく", parts: 72 },
    { id: "swirl", name: "⑫ うずまき", note: "ぐるぐる回って吸いこむ", parts: 1 },
    { id: "bubble", name: "⑬ あわ", note: "水のあわがのぼる", parts: 70 },
    { id: "pixel", name: "⑭ ドット", note: "四角がぱらぱら埋まる", parts: 96 },
    { id: "rainbow", name: "⑮ にじ", note: "7色が順にかさなる", parts: 7 },
    { id: "cloud", name: "⑯ 雲", note: "雲が左右から集まる", parts: 24, mark: "☁️" },
    { id: "snow", name: "⑰ 雪", note: "雪がふって白くなる", parts: 80, mark: "❄️" },
    { id: "page", name: "⑱ ページめくり", note: "紙が横にめくれる", parts: 1 },
    { id: "earth", name: "⑲ ちきゅう", note: "地球がどんどん近づく", parts: 1, mark: "🌏" },
    { id: "paw", name: "⑳ 足あと", note: "生き物が歩いていく", parts: 14, mark: "🐾" }
];

export default {
    name: "ReturnEffectCompare",
    data() {
        return {
            effects: EFFECTS,
            speeds: [
                { label: "ゆっくり", value: 2 },
                { label: "ふつう", value: 1 },
                { label: "はやい", value: 0.6 }
            ],
            speed: 1,
            current: null,
            phase: "idle",     // idle → in（覆う）→ out（消える）→ idle
            screen: "other",
            origin: { x: 0, y: 0 },
            run: 0
        };
    },
    computed: {
        vars() {
            return {
                "--cover": COVER_MS * this.speed + "ms",
                "--fade": FADE_MS * this.speed + "ms",
                "--x": this.origin.x + "px",
                "--y": this.origin.y + "px"
            };
        }
    },
    beforeUnmount() {
        this.clearTimers();
    },
    methods: {
        clearTimers() {
            (this.timers || []).forEach(clearTimeout);
            this.timers = [];
        },
        play(effect, event) {
            this.clearTimers();
            const box = event.currentTarget.getBoundingClientRect();
            this.origin = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
            this.current = effect;
            this.screen = "other";
            this.phase = "in";
            this.run += 1;
            this.timers.push(setTimeout(() => {
                this.screen = "monitor";
                this.phase = "out";
            }, COVER_MS * this.speed));
            this.timers.push(setTimeout(() => { this.phase = "idle"; }, (COVER_MS + FADE_MS) * this.speed));
        },
        // 部品1つずつの場所と、出るタイミング
        partStyle(n) {
            const id = this.current.id;
            const random = seed => Math.abs(Math.sin(n * seed) * 10000) % 1;
            const delay = share => `calc(var(--cover) * ${share.toFixed(3)})`;
            if (id === "rings") return { animationDelay: delay((n - 1) * 0.14) };
            if (id === "speed") {
                return { "--angle": n * 7.5 + "deg", animationDelay: delay(random(12.9) * 0.45) };
            }
            if (id === "hex") {
                const column = (n - 1) % 8;
                const row = Math.floor((n - 1) / 8);
                return {
                    left: `${column * 13.5 + (row % 2) * 6.75 - 6}vw`,
                    top: `${row * 11 - 6}vh`,
                    animationDelay: delay(((column + row) / 16) * 0.6)
                };
            }
            if (id === "leaf") {
                return {
                    left: `${((n - 1) % 9) * 12 - 6 + random(3.1) * 8}vw`,
                    top: `${Math.floor((n - 1) / 9) * 11 - 8 + random(7.7) * 6}vh`,
                    "--turn": Math.round(random(5.3) * 360) + "deg",
                    animationDelay: delay(random(9.1) * 0.5)
                };
            }
            const scatter = (columns, rows) => ({
                left: `${((n - 1) % columns) * (100 / columns) + random(3.1) * 6 - 4}vw`,
                top: `${Math.floor((n - 1) / columns) * (100 / rows) + random(7.7) * 6 - 4}vh`
            });
            if (id === "firework") {
                // 24本ずつ、3つの花火
                const burst = Math.floor((n - 1) / 24);
                const colors = ["#f472b6", "#fde047", "#67e8f9"];
                return {
                    left: ["30%", "70%", "50%"][burst],
                    top: ["35%", "30%", "65%"][burst],
                    background: colors[burst],
                    boxShadow: `0 0 12px ${colors[burst]}`,
                    "--angle": (n % 24) * 15 + "deg",
                    animationDelay: delay(burst * 0.2)
                };
            }
            if (id === "bubble") {
                const size = 8 + random(5.3) * 16;
                return {
                    ...scatter(7, 10),
                    width: size + "vmin",
                    height: size + "vmin",
                    animationDelay: delay(random(9.1) * 0.5)
                };
            }
            if (id === "pixel") {
                return {
                    left: ((n - 1) % 8) * 12.5 + "vw",
                    top: Math.floor((n - 1) / 8) * (100 / 12) + "vh",
                    animationDelay: delay(random(12.9) * 0.75)
                };
            }
            if (id === "rainbow") {
                const colors = ["#ef4444", "#f97316", "#facc15", "#22c55e", "#0ea5e9", "#4f46e5", "#a855f7"];
                return { background: colors[n - 1], animationDelay: delay((n - 1) * 0.08) };
            }
            if (id === "cloud") {
                const row = Math.floor((n - 1) / 4);
                return {
                    left: `${((n - 1) % 4) * 26 - 8}vw`,
                    top: `${row * 17 - 8}vh`,
                    "--from": (n % 2 ? -110 : 110) + "vw",
                    animationDelay: delay(random(4.7) * 0.3)
                };
            }
            if (id === "snow") {
                return { ...scatter(8, 10), animationDelay: delay(random(9.1) * 0.5) };
            }
            if (id === "paw") {
                return {
                    left: `${4 + (n - 1) * 6.5}vw`,
                    top: `${82 - (n - 1) * 5.6 + (n % 2 ? -4 : 4)}vh`,
                    animationDelay: delay(((n - 1) / 14) * 0.75)
                };
            }
            return {};
        }
    }
};
</script>

<style scoped>
.compare { min-height: 100vh; text-align: left; }
.stage { min-height: 100vh; padding: 12px 16px 24px; }
.stage-other { background: #e8f5e9; color: #1b3a24; }
.stage-monitor {
    background-color: #0b1220;
    background-image: linear-gradient(rgba(34, 211, 238, 0.12) 1px, transparent 1px),
        linear-gradient(90deg, rgba(34, 211, 238, 0.12) 1px, transparent 1px);
    background-size: 32px 32px;
    color: #a5f3fc;
}
.bar { display: flex; align-items: center; gap: 12px; }
h1 { margin: 0; font-size: 20px; font-weight: 800; }
button {
    border: 1px solid #94a3b8;
    border-radius: 8px;
    background: #fff;
    color: #1e293b;
    cursor: pointer;
}
.back { padding: 6px 14px; font-size: 14px; font-weight: 700; }
.where { margin: 16px 0; font-size: 18px; font-weight: 700; }
.panel { max-width: 720px; margin: 0 auto; }
.speeds { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; font-size: 14px; font-weight: 700; }
.speeds button { padding: 6px 12px; }
.speeds button.on { border-color: #0f766e; background: #0f766e; color: #fff; }
.effects { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
.effect { display: flex; flex-direction: column; gap: 4px; padding: 14px 12px; text-align: left; }
.effect.last { border: 3px solid #0f766e; padding: 12px 10px; }
.effect-name { font-size: 15px; font-weight: 800; }
.effect-note { color: #64748b; font-size: 12px; }

.fx { position: fixed; inset: 0; z-index: 1000; overflow: hidden; }
.fx i { position: absolute; display: block; font-style: normal; }

/* ①② 白い光 */
.fx-white::before, .fx-touch::before {
    content: "";
    position: absolute;
    left: 50%;
    top: 50%;
    width: 300vmax;
    height: 300vmax;
    border-radius: 50%;
    background: #fff;
    transform: translate(-50%, -50%) scale(0);
    animation: grow var(--cover) ease forwards;
}
.fx-touch::before {
    left: var(--x);
    top: var(--y);
    background: radial-gradient(circle, #fff 30%, #a5f3fc 55%, #fff 70%);
}
.fx-white.is-out, .fx-touch.is-out { animation: fade var(--fade) ease forwards; }
.fx-white.is-out::before, .fx-touch.is-out::before { transform: translate(-50%, -50%) scale(1); animation: none; }
@keyframes grow { to { transform: translate(-50%, -50%) scale(1); } }
@keyframes fade { to { opacity: 0; } }

/* ③ 光の輪 */
.fx-rings { background: #06283d; animation: appear var(--cover) ease both; }
.fx-rings i {
    left: 50%;
    top: 50%;
    width: 40vmax;
    height: 40vmax;
    border: 3vmax solid #22d3ee;
    border-radius: 50%;
    box-shadow: 0 0 40px #22d3ee, inset 0 0 40px #22d3ee;
    transform: translate(-50%, -50%) scale(0);
    animation: ring var(--cover) ease-out forwards;
}
.fx-rings.is-out { animation: fade var(--fade) ease forwards; }
@keyframes appear { from { opacity: 0; } 60% { opacity: 1; } }
@keyframes ring { to { transform: translate(-50%, -50%) scale(4); opacity: 0.3; } }

/* ④ 扉 */
.fx-door i {
    top: 0;
    bottom: 0;
    width: 50.5%;
    background: repeating-linear-gradient(0deg, #334155 0 46px, #1e293b 46px 50px);
    animation: var(--cover) cubic-bezier(0.7, 0, 0.3, 1) forwards;
}
.fx-door i:nth-child(1) { left: 0; border-right: 6px solid #22d3ee; transform: translateX(-101%); animation-name: shut; }
.fx-door i:nth-child(2) { right: 0; border-left: 6px solid #22d3ee; transform: translateX(101%); animation-name: shut; }
.fx-door.is-out i { transform: none; animation-duration: var(--fade); }
.fx-door.is-out i:nth-child(1) { animation-name: open-left; }
.fx-door.is-out i:nth-child(2) { animation-name: open-right; }
@keyframes shut { to { transform: none; } }
@keyframes open-left { to { transform: translateX(-101%); } }
@keyframes open-right { to { transform: translateX(101%); } }

/* ⑤ しぼり：丸い穴のまわりの影で、画面を暗くする */
.fx-iris i {
    left: var(--x);
    top: var(--y);
    width: 220vmax;
    height: 220vmax;
    border-radius: 50%;
    box-shadow: 0 0 0 300vmax #020617;
    transform: translate(-50%, -50%);
    animation: iris-close var(--cover) cubic-bezier(0.2, 0.6, 0.4, 1) forwards;
}
.fx-iris.is-out i { left: 50%; top: 50%; width: 0; height: 0; animation: iris-open var(--fade) ease-out forwards; }
@keyframes iris-close { to { width: 0; height: 0; left: 50%; top: 50%; } }
@keyframes iris-open { to { width: 220vmax; height: 220vmax; } }

/* ⑥ ワープ */
.fx-speed { background: #020617; animation: appear var(--cover) ease both; }
.fx-speed i {
    left: 50%;
    top: 50%;
    width: 30vmax;
    height: 4px;
    border-radius: 4px;
    background: linear-gradient(90deg, transparent, #fff);
    transform-origin: left center;
    opacity: 0;
    animation: streak calc(var(--cover) * 0.55) ease-in forwards;
}
.fx-speed::after {
    content: "";
    position: absolute;
    inset: 0;
    background: radial-gradient(circle, #fff, #67e8f9);
    opacity: 0;
    animation: flash var(--cover) ease-in forwards;
}
.fx-speed.is-out { animation: fade var(--fade) ease forwards; }
.fx-speed.is-out::after { opacity: 1; animation: none; }
@keyframes streak {
    from { opacity: 1; transform: rotate(var(--angle)) translateX(3vmax) scaleX(0.1); }
    to { opacity: 1; transform: rotate(var(--angle)) translateX(70vmax) scaleX(2); }
}
@keyframes flash { 60% { opacity: 0; } to { opacity: 1; } }

/* ⑦ 六角タイル */
.fx-hex i {
    width: 16vw;
    height: 15vh;
    background: #0f766e;
    clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
    transform: scale(0);
    animation: pop calc(var(--cover) * 0.4) ease-out forwards;
}
.fx-hex i:nth-child(3n) { background: #14b8a6; }
.fx-hex i:nth-child(3n + 1) { background: #115e59; }
.fx-hex { animation: fill-teal var(--cover) step-end forwards; }
.fx-hex.is-out { animation: fade var(--fade) ease forwards; background: #0f766e; }
.fx-hex.is-out i { transform: scale(1.2); animation: none; }
@keyframes pop { to { transform: scale(1.2); } }
@keyframes fill-teal { to { background: #0f766e; } }

/* ⑧ 葉っぱ */
.fx-leaf { animation: fill-leaf var(--cover) ease-in forwards; }
.fx-leaf i {
    font-size: 18vmin;
    opacity: 0;
    animation: leaf calc(var(--cover) * 0.5) ease-out forwards;
}
.fx-leaf.is-out { background: #14532d; animation: fade var(--fade) ease forwards; }
.fx-leaf.is-out i { opacity: 1; transform: rotate(var(--turn)); animation: none; }
@keyframes leaf {
    from { opacity: 0; transform: translate(-40vw, -20vh) rotate(0); }
    to { opacity: 1; transform: rotate(var(--turn)); }
}
@keyframes fill-leaf { 0%, 55% { background: transparent; } to { background: #14532d; } }

/* ⑨ 波 */
.fx-wave i {
    left: -50%;
    width: 200%;
    height: 130%;
    top: 100%;
    border-radius: 42% 45% 0 0 / 8% 10% 0 0;
    background: #0284c7;
    animation: rise var(--cover) ease-in-out forwards;
}
.fx-wave i:nth-child(1) { background: #7dd3fc; border-radius: 45% 40% 0 0 / 11% 7% 0 0; animation-duration: calc(var(--cover) * 0.8); }
.fx-wave.is-out { animation: fade var(--fade) ease forwards; }
.fx-wave.is-out i { top: -15%; animation: none; }
@keyframes rise { to { top: -15%; } }

/* ⑩ モニターの電源：上下から消えて、光の線、また広がる */
.fx-tv i:nth-child(1), .fx-tv i:nth-child(2) {
    left: 0;
    right: 0;
    height: 50.5%;
    background: #000;
    animation: var(--cover) ease-in forwards;
}
.fx-tv i:nth-child(1) { top: 0; transform: translateY(-100%); animation-name: shut-y; }
.fx-tv i:nth-child(2) { bottom: 0; transform: translateY(100%); animation-name: shut-y; }
.fx-tv i:nth-child(3) {
    left: 0;
    right: 0;
    top: calc(50% - 3px);
    height: 6px;
    background: #fff;
    box-shadow: 0 0 30px 8px #67e8f9;
    opacity: 0;
    animation: line var(--cover) ease forwards;
}
.fx-tv.is-out i { animation-duration: var(--fade); }
.fx-tv.is-out i:nth-child(1) { transform: none; animation-name: open-up; }
.fx-tv.is-out i:nth-child(2) { transform: none; animation-name: open-down; }
.fx-tv.is-out i:nth-child(3) { display: none; }
@keyframes shut-y { 75%, 100% { transform: none; } }
@keyframes open-up { to { transform: translateY(-100%); } }
@keyframes open-down { to { transform: translateY(100%); } }
@keyframes line { 0%, 65% { opacity: 0; transform: scaleX(1); } 75% { opacity: 1; } 100% { opacity: 1; transform: scaleX(0.05); } }

/* ⑪ 花火 */
.fx-firework { background: #0b1026; animation: appear var(--cover) ease both; }
.fx-firework i {
    width: 2vmin;
    height: 2vmin;
    border-radius: 50%;
    opacity: 0;
    animation: burst calc(var(--cover) * 0.6) ease-out forwards;
}
.fx-firework.is-out { animation: fade var(--fade) ease forwards; }
@keyframes burst {
    from { opacity: 1; transform: rotate(var(--angle)) translateX(0); }
    to { opacity: 0.8; transform: rotate(var(--angle)) translateX(30vmin); }
}

/* ⑫ うずまき */
.fx-swirl i {
    left: 50%;
    top: 50%;
    width: 300vmax;
    height: 300vmax;
    border-radius: 50%;
    background: repeating-conic-gradient(from 0deg, #312e81 0 20deg, #6366f1 20deg 40deg);
    transform: translate(-50%, -50%) scale(0) rotate(0);
    animation: swirl var(--cover) ease-in forwards;
}
.fx-swirl.is-out { animation: fade var(--fade) ease forwards; }
.fx-swirl.is-out i { transform: translate(-50%, -50%) rotate(360deg); animation: none; }
@keyframes swirl { to { transform: translate(-50%, -50%) scale(1) rotate(360deg); } }

/* ⑬ あわ */
.fx-bubble { animation: fill-water var(--cover) ease-in forwards; }
.fx-bubble i {
    border: 2px solid #fff;
    border-radius: 50%;
    background: radial-gradient(circle at 30% 30%, #fff 0 8%, rgba(186, 230, 253, 0.85) 30%, rgba(14, 165, 233, 0.8));
    opacity: 0;
    animation: float-up calc(var(--cover) * 0.5) ease-out forwards;
}
.fx-bubble.is-out { background: #0ea5e9; animation: fade var(--fade) ease forwards; }
.fx-bubble.is-out i { opacity: 1; animation: none; }
@keyframes float-up { from { opacity: 0; transform: translateY(60vh); } to { opacity: 1; transform: none; } }
@keyframes fill-water { 0%, 55% { background: transparent; } to { background: #0ea5e9; } }

/* ⑭ ドット */
.fx-pixel i {
    width: 12.6vw;
    height: 8.5vh;
    background: #0f172a;
    opacity: 0;
    animation: blink calc(var(--cover) * 0.25) step-end forwards;
}
.fx-pixel i:nth-child(5n) { background: #1d4ed8; }
.fx-pixel i:nth-child(7n) { background: #22d3ee; }
.fx-pixel.is-out { animation: fade var(--fade) steps(5) forwards; }
.fx-pixel.is-out i { opacity: 1; animation: none; }
@keyframes blink { 1%, 100% { opacity: 1; } }

/* ⑮ にじ */
.fx-rainbow i {
    left: 50%;
    top: 100%;
    width: 320vmax;
    height: 320vmax;
    border-radius: 50%;
    transform: translate(-50%, -50%) scale(0);
    animation: grow calc(var(--cover) * 0.52) ease-in forwards;
}
.fx-rainbow.is-out { animation: fade var(--fade) ease forwards; }
.fx-rainbow.is-out i { transform: translate(-50%, -50%) scale(1); animation: none; }

/* ⑯ 雲 */
.fx-cloud { animation: fill-sky var(--cover) ease-in forwards; }
.fx-cloud i {
    font-size: 34vmin;
    line-height: 1;
    transform: translateX(var(--from));
    animation: gather calc(var(--cover) * 0.7) ease-out forwards;
}
.fx-cloud.is-out { background: #bae6fd; animation: fade var(--fade) ease forwards; }
.fx-cloud.is-out i { transform: none; animation: none; }
@keyframes gather { to { transform: none; } }
@keyframes fill-sky { 0%, 50% { background: transparent; } to { background: #bae6fd; } }

/* ⑰ 雪 */
.fx-snow { animation: fill-snow var(--cover) ease-in forwards; }
.fx-snow i {
    font-size: 9vmin;
    opacity: 0;
    animation: fall calc(var(--cover) * 0.5) ease-out forwards;
}
.fx-snow.is-out { background: #f8fafc; animation: fade var(--fade) ease forwards; }
.fx-snow.is-out i { opacity: 1; animation: none; }
@keyframes fall { from { opacity: 0; transform: translateY(-50vh) rotate(0); } to { opacity: 1; transform: rotate(180deg); } }
@keyframes fill-snow { 0%, 45% { background: transparent; } to { background: #f8fafc; } }

/* ⑱ ページめくり */
.fx-page i {
    inset: 0;
    background: linear-gradient(90deg, #d6c7a1, #fffbeb 18%, #fef3c7);
    box-shadow: -20px 0 40px rgba(0, 0, 0, 0.35);
    transform: translateX(100%);
    animation: turn-in var(--cover) cubic-bezier(0.6, 0, 0.3, 1) forwards;
}
.fx-page.is-out i { transform: none; animation: turn-out var(--fade) ease-in forwards; }
@keyframes turn-in { to { transform: none; } }
@keyframes turn-out { to { transform: translateX(-110%); } }

/* ⑲ ちきゅう */
.fx-earth { background: #020617; animation: appear var(--cover) ease both; }
.fx-earth i {
    left: 50%;
    top: 50%;
    font-size: 40vmin;
    line-height: 1;
    transform: translate(-50%, -50%) scale(0.05);
    animation: approach var(--cover) cubic-bezier(0.6, 0, 0.9, 0.5) forwards;
}
.fx-earth.is-out { animation: fade var(--fade) ease forwards; }
.fx-earth.is-out i { transform: translate(-50%, -50%) scale(8); animation: none; }
@keyframes approach { to { transform: translate(-50%, -50%) scale(8); } }

/* ⑳ 足あと */
.fx-paw { animation: fill-ground var(--cover) ease-in forwards; }
.fx-paw i {
    font-size: 12vmin;
    opacity: 0;
    transform: rotate(55deg);
    animation: step calc(var(--cover) * 0.15) ease-out forwards;
}
.fx-paw.is-out { background: #fde68a; animation: fade var(--fade) ease forwards; }
.fx-paw.is-out i { opacity: 1; animation: none; }
@keyframes step { from { opacity: 0; transform: rotate(55deg) scale(1.8); } to { opacity: 1; transform: rotate(55deg); } }
@keyframes fill-ground { 0%, 70% { background: rgba(253, 230, 138, 0); } to { background: #fde68a; } }
</style>
