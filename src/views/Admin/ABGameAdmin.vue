<template>
    <!-- ■ABゲームの問題（abGameQuestions）の文言・写真・そのほかの情報を、直す管理画面。
         いまある問題を直すだけ（新しい問題を足す・消すはできない） -->
    <div class="min-h-screen bg-slate-100 text-left">
        <header class="sticky top-0 z-20 border-b border-slate-300 bg-white/95 backdrop-blur">
            <div class="mx-auto max-w-4xl px-4 py-3">
                <div class="flex items-center justify-between gap-3">
                    <h1 class="text-lg font-black text-slate-800 md:text-xl">ABゲームの問題をなおす</h1>
                    <button class="rounded-lg border border-slate-400 bg-white px-3 py-1.5 text-sm font-bold hover:bg-slate-100" @click="$router.back()">もどる</button>
                </div>
                <div v-if="locations.length > 1" class="mt-2 flex flex-wrap gap-2">
                    <button
                        v-for="loc in locations"
                        :key="loc"
                        type="button"
                        class="rounded-full border px-4 py-1.5 text-sm font-bold transition"
                        :class="location === loc ? 'border-slate-800 bg-slate-800 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'"
                        @click="location = loc; activeId = ''"
                    >
                        {{ cityName(loc) }}（{{ countOf(loc) }}）
                    </button>
                </div>
                <!-- 問題のタブ（1問め・2問め…） -->
                <div v-if="locationQuestions.length" class="mt-2 flex flex-wrap gap-2">
                    <button
                        v-for="(item, index) in locationQuestions"
                        :key="item.id"
                        type="button"
                        class="rounded-full border px-4 py-1.5 text-sm font-bold transition"
                        :class="activeId === item.id ? 'border-emerald-700 bg-emerald-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'"
                        @click="activeId = item.id"
                    >
                        {{ index + 1 }}問め<span v-if="isChanged(item)" class="ml-1 text-amber-300">●</span>
                    </button>
                </div>
            </div>
        </header>

        <main class="mx-auto max-w-4xl space-y-4 px-4 py-4">
            <p v-if="loading" class="py-10 text-center text-slate-500">よみこみ中…</p>
            <p v-else-if="loadError" class="py-10 text-center font-bold text-red-600">{{ loadError }}</p>
            <p v-else-if="!shownQuestions.length" class="py-10 text-center text-slate-500">問題がありません</p>

            <!-- ■選択肢の文言（街ごと）：上のメーターの文言・写真の下の文言・選択肢の写真を、別々に直せる -->
            <section v-if="side" class="rounded-2xl border border-sky-300 bg-white p-4 shadow-sm">
                <div class="mb-2 flex flex-wrap items-center gap-2">
                    <span class="rounded-full bg-sky-700 px-3 py-1 text-sm font-black text-white">{{ cityName(location) }}の選択肢の文言</span>
                    <span v-if="sideChanged" class="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">まだ保存していません</span>
                    <span v-else-if="side.savedAt" class="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">保存しました</span>
                </div>
                <p class="mb-3 text-xs text-slate-500">空のところは、いまの標準の文言のままです。この街の全部の問題に反映されます。</p>
                <div class="grid gap-4 md:grid-cols-2">
                    <div v-for="s in ['A', 'C']" :key="s" class="rounded-xl border border-slate-200 p-3">
                        <p class="mb-2 text-sm font-black text-slate-700">選択肢 {{ s }}</p>
                        <label class="block text-xs font-bold text-slate-600">上のメーターの文言</label>
                        <input v-model="side.draft[s].meter" type="text" class="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm" placeholder="例：⚡ 自然を壊さないエネルギー">
                        <label class="mt-2 block text-xs font-bold text-slate-600">写真の下の文言</label>
                        <input v-model="side.draft[s].choice" type="text" class="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm" placeholder="例：自然を壊さないエネルギー">
                        <label class="mt-2 block text-xs font-bold text-slate-600">選択肢の写真</label>
                        <img :src="sideImageSrc(s)" class="mt-1 h-28 w-full rounded-xl border border-slate-200 object-cover" alt="">
                        <div class="mt-1 flex flex-wrap items-center gap-2">
                            <label class="cursor-pointer rounded-lg border border-slate-400 bg-white px-3 py-1.5 text-sm font-bold hover:bg-slate-100">
                                写真をえらびなおす
                                <input type="file" accept="image/*" class="hidden" @change="pickSideImage(s, $event)">
                            </label>
                            <button type="button" class="text-xs text-slate-500 underline" @click="side.draft[s].img = ''">標準の写真にもどす</button>
                        </div>
                        <p class="mt-1 text-[11px] text-slate-400">いまの指定：{{ side.draft[s].img ? "あたらしくえらんだ写真" : "標準の写真" }}</p>
                        <!-- 写真の「？」をタップすると出る説明 -->
                        <label class="mt-3 block text-xs font-bold text-slate-600">「？」をタップすると出る説明：題名</label>
                        <input v-model="side.draft[s].helpTitle" type="text" class="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm" :placeholder="defaultHelp(s).title || '（標準の説明はありません）'">
                        <label class="mt-2 block text-xs font-bold text-slate-600">「？」をタップすると出る説明：本文</label>
                        <textarea v-model="side.draft[s].helpBody" rows="6" class="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm" :placeholder="defaultHelp(s).body || '（標準の説明はありません）'"></textarea>
                        <button type="button" class="text-xs text-slate-500 underline" @click="side.draft[s].helpTitle = ''; side.draft[s].helpBody = ''">標準の説明にもどす</button>
                    </div>
                </div>
                <div class="mt-3 flex flex-wrap items-center gap-3">
                    <button type="button" class="rounded-xl bg-sky-600 px-6 py-2 text-sm font-black text-white shadow-sm hover:bg-sky-700 disabled:opacity-40" :disabled="!sideChanged || side.saving" @click="saveSide">{{ side.saving ? "保存中…" : "保存する" }}</button>
                    <button type="button" class="rounded-xl border border-slate-400 bg-white px-4 py-2 text-sm font-bold hover:bg-slate-100 disabled:opacity-40" :disabled="!sideChanged || side.saving" @click="resetSide">変更を取り消す</button>
                    <p v-if="side.error" class="text-sm font-bold text-red-600">{{ side.error }}</p>
                </div>
            </section>

            <section
                v-for="q in shownQuestions"
                :key="q.id"
                class="rounded-2xl border border-slate-300 bg-white p-4 shadow-sm"
            >
                <div class="mb-3 flex flex-wrap items-center gap-2">
                    <span class="rounded-full bg-emerald-700 px-3 py-1 text-sm font-black text-white">{{ cityName(q.location) }} {{ q.original.order }}問め</span>
                    <span v-if="isChanged(q)" class="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">まだ保存していません</span>
                    <span v-else-if="q.savedAt" class="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">保存しました</span>
                    <span class="ml-auto text-xs text-slate-400">id: {{ q.id }}</span>
                </div>

                <!-- 画面の上の一言＋問題の写真 -->
                <div class="grid gap-4 md:grid-cols-2">
                    <div>
                        <label class="block text-sm font-bold text-slate-700">問題の一言（画面の上に出る文）</label>
                        <textarea v-model="q.draft.bComment" rows="4" class="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"></textarea>

                        <label class="mt-3 block text-sm font-bold text-slate-700">正解</label>
                        <div class="mt-1 flex gap-2">
                            <button
                                v-for="side in ['A', 'C']"
                                :key="side"
                                type="button"
                                class="rounded-lg border px-5 py-1.5 text-sm font-black"
                                :class="q.draft.correct === side ? 'border-emerald-700 bg-emerald-600 text-white' : 'border-slate-300 bg-white text-slate-700'"
                                @click="q.draft.correct = side"
                            >{{ side }}</button>
                        </div>

                        <label class="mt-3 block text-sm font-bold text-slate-700">順番（数字が小さいほど先）</label>
                        <input v-model.number="q.draft.order" type="number" min="1" class="mt-1 w-24 rounded-lg border border-slate-300 p-2 text-sm">
                    </div>

                    <div>
                        <label class="block text-sm font-bold text-slate-700">問題の写真</label>
                        <img v-if="q.draft.imgB" :src="imageSrc(q.draft.imgB)" class="mt-1 h-40 w-40 rounded-xl border border-slate-200 object-cover" alt="">
                        <p v-else class="mt-1 text-sm text-slate-400">写真なし</p>
                        <div class="mt-2 flex flex-wrap items-center gap-2">
                            <label class="cursor-pointer rounded-lg border border-slate-400 bg-white px-3 py-1.5 text-sm font-bold hover:bg-slate-100">
                                写真をえらびなおす
                                <input type="file" accept="image/*" class="hidden" @change="pickImage(q, 'imgB', $event)">
                            </label>
                            <button type="button" class="text-xs text-slate-500 underline" @click="q.draft.imgB = q.original.imgB">もとにもどす</button>
                        </div>
                        <p class="mt-1 break-all text-[11px] text-slate-400">いまの指定：{{ shortName(q.draft.imgB) }}</p>

                        <label class="mt-3 block text-sm font-bold text-slate-700">問題の写真の提供元（空なら出ない）</label>
                        <input v-model="q.draft.imgBCredit" type="text" class="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm">
                    </div>
                </div>

                <hr class="my-4 border-slate-200">

                <!-- 正解したあとに出る説明 -->
                <div class="grid gap-4 md:grid-cols-2">
                    <div>
                        <label class="block text-sm font-bold text-slate-700">正解したあとの写真</label>
                        <img v-if="q.draft.qaImage" :src="imageSrc(q.draft.qaImage)" class="mt-1 h-40 w-40 rounded-xl border border-slate-200 bg-white object-contain" alt="">
                        <p v-else class="mt-1 text-sm text-slate-400">写真なし</p>
                        <div class="mt-2 flex flex-wrap items-center gap-2">
                            <label class="cursor-pointer rounded-lg border border-slate-400 bg-white px-3 py-1.5 text-sm font-bold hover:bg-slate-100">
                                写真をえらびなおす
                                <input type="file" accept="image/*" class="hidden" @change="pickImage(q, 'qaImage', $event)">
                            </label>
                            <button type="button" class="text-xs text-slate-500 underline" @click="q.draft.qaImage = q.original.qaImage">もとにもどす</button>
                        </div>
                        <p class="mt-1 break-all text-[11px] text-slate-400">いまの指定：{{ shortName(q.draft.qaImage) }}</p>

                        <label class="mt-3 block text-sm font-bold text-slate-700">この写真の提供元（空なら出ない）</label>
                        <input v-model="q.draft.qaCredit" type="text" class="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm">
                    </div>

                    <div>
                        <label class="block text-sm font-bold text-slate-700">正解したあとの説明</label>
                        <textarea v-model="q.draft.comment" rows="7" class="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"></textarea>
                        <p class="mt-1 text-[11px] text-slate-400">※ HTMLのタグ（&lt;br&gt; など）が使えます。そのまま画面に出ます</p>
                    </div>
                </div>

                <!-- 正解のサマリー（正解したあとの説明の下に出る。空のときは画面に出ない） -->
                <label class="mt-4 block text-sm font-bold text-slate-700">正解のサマリー（まとめの一文。空なら画面に出ない）</label>
                <textarea v-model="q.draft.summary" rows="3" class="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm" placeholder="例：この問題のまとめを、短く書きます"></textarea>

                <!-- SDGsのアイコン -->
                <label class="mt-4 block text-sm font-bold text-slate-700">出すSDGsのアイコン（タップで入れる／外す）</label>
                <div class="mt-1 flex flex-wrap gap-1.5">
                    <button
                        v-for="n in 17"
                        :key="n"
                        type="button"
                        class="rounded-md border-2 p-0.5 transition"
                        :class="q.draft.showIcons.includes(n) ? 'border-emerald-600 opacity-100' : 'border-transparent opacity-30'"
                        @click="toggleIcon(q, n)"
                    >
                        <img :src="`/images/ABGames/SDGs${n}.png`" class="h-10 w-10 rounded" :alt="`SDGs ${n}`">
                    </button>
                </div>

                <div class="mt-4 flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        class="rounded-xl bg-emerald-600 px-6 py-2 text-sm font-black text-white shadow-sm hover:bg-emerald-700 disabled:opacity-40"
                        :disabled="!isChanged(q) || q.saving"
                        @click="save(q)"
                    >{{ q.saving ? "保存中…" : "保存する" }}</button>
                    <button
                        type="button"
                        class="rounded-xl border border-slate-400 bg-white px-4 py-2 text-sm font-bold hover:bg-slate-100 disabled:opacity-40"
                        :disabled="!isChanged(q) || q.saving"
                        @click="reset(q)"
                    >変更を取り消す</button>
                    <button
                        type="button"
                        class="rounded-xl border border-sky-500 bg-sky-50 px-4 py-2 text-sm font-bold text-sky-800 hover:bg-sky-100"
                        @click="openPreview(q)"
                    >👁 プレビュー（保存前でも見られる）</button>
                    <p v-if="q.error" class="text-sm font-bold text-red-600">{{ q.error }}</p>
                </div>
            </section>
        </main>

        <!-- ■プレビュー：実際のゲームと同じ画面に、いま入力している内容（保存前でもOK）を出す。データベースには何も書かない -->
        <div v-if="previewing" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-3" @click.self="previewing = null">
            <div class="my-4 w-full max-w-2xl rounded-2xl bg-[#f4f1e8] p-2 shadow-xl">
                <div class="flex items-center justify-between px-3 pt-2">
                    <p class="text-xs font-bold text-slate-500">プレビュー（保存していない内容も出ます）</p>
                    <button type="button" class="rounded-lg border border-slate-400 bg-white px-3 py-1 text-sm font-bold hover:bg-slate-100" @click="previewing = null">とじる</button>
                </div>
                <ABGameProposalB
                    :key="previewKey"
                    embedded
                    :city="previewing.location"
                    :preview-questions="[previewing.draft]"
                    :preview-side-text="previewing.sideText"
                    @finish="previewing = null"
                />
            </div>
        </div>
    </div>
</template>

<script>
import db from "@/firebase.js";
import { compressCardImage } from "@/utils/creatureCard.js";
import ABGameProposalB from "@/views/ABGame/ABGameProposalB.vue";
import { SIDE_TEXT } from "@/views/ABGame/sideText.js";

// ■直せる項目（location は変えない。新しい問題の追加・削除もしない）
const FIELDS = ["order", "bComment", "imgB", "imgBCredit", "qaImage", "qaCredit", "correct", "showIcons", "comment", "summary"];
const CITY_NAMES = { hiratsuka: "平塚", kushiro: "釧路", kyoto: "京都" };

function pick(data) {
    return {
        order: Number(data.order) || 1,
        bComment: data.bComment || "",
        imgB: data.imgB || "",
        imgBCredit: data.imgBCredit || "",
        qaImage: data.qaImage || "",
        qaCredit: data.qaCredit || "",
        correct: data.correct === "C" ? "C" : "A",
        showIcons: Array.isArray(data.showIcons) ? data.showIcons.slice() : [],
        comment: data.comment || "",
        summary: data.summary || ""
    };
}

// ■選択肢の写真の標準（空のときは、ゲームはこれを使う）
const DEFAULT_SIDE_IMG = {
    hiratsuka: { A: "/images/ABGames/env1.jpg", C: "/images/ABGames/env2.jpg" },
    kushiro: { A: "/images/ABGames/kushiro/env1.jpg", C: "/images/ABGames/kushiro/env2.jpg" },
    kyoto: { A: "/images/ABGames/kyoto/env1.jpg", C: "/images/ABGames/kyoto/env2.jpg" }
};

// ■街ごとの選択肢の文言・写真（上のメーターの文言 meter／写真の下の文言 choice）。ドキュメント side-<街> に入れる
function pickSide(data) {
    const one = side => ({
        meter: (data && data[side] && data[side].meter) || "",
        choice: (data && data[side] && data[side].choice) || "",
        img: (data && data[side] && data[side].img) || "",
        helpTitle: (data && data[side] && data[side].helpTitle) || "",
        helpBody: (data && data[side] && data[side].helpBody) || ""
    });
    return { A: one("A"), C: one("C") };
}

export default {
    name: "ABGameAdmin",

    components: { ABGameProposalB },

    data() {
        return { loading: true, loadError: "", questions: [], location: "", previewing: null, previewKey: 0, activeId: "", sides: {} };
    },

    computed: {
        locations() {
            return [...new Set(this.questions.map(q => q.location))];
        },
        // ■いまの街の問題（順番どおり）
        locationQuestions() {
            return this.questions
                .filter(q => q.location === this.location)
                .sort((a, b) => a.original.order - b.original.order);
        },
        // ■いまの街の、選択肢の文言
        side() {
            return this.sides[this.location] || null;
        },
        sideChanged() {
            return !!this.side && JSON.stringify(this.side.draft) !== JSON.stringify(this.side.original);
        },
        // ■タブでえらんだ1問だけ出す
        shownQuestions() {
            const hit = this.locationQuestions.find(q => q.id === this.activeId);
            const one = hit || this.locationQuestions[0];
            return one ? [one] : [];
        }
    },

    async mounted() {
        try {
            const snapshot = await db.collection("abGameQuestions").get();
            const sides = {};
            snapshot.docs.forEach(doc => {
                if (doc.id.startsWith("side-")) {
                    const saved = pickSide(doc.data().sideText);
                    sides[doc.id.slice(5)] = { original: saved, draft: pickSide(saved), saving: false, error: "", savedAt: 0 };
                }
            });
            this.questions = snapshot.docs.filter(doc => !doc.id.startsWith("side-")).map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    location: data.location || "hiratsuka",
                    original: pick(data),
                    draft: pick(data),
                    saving: false,
                    error: "",
                    savedAt: 0
                };
            });
            // ■ドキュメントがまだ無い街も、空の枠は出す（空のところは、標準の文言のまま）
            this.locations.forEach(loc => {
                if (!sides[loc]) sides[loc] = { original: pickSide(null), draft: pickSide(null), saving: false, error: "", savedAt: 0 };
            });
            this.sides = sides;
            this.location = this.locations.includes("hiratsuka") ? "hiratsuka" : (this.locations[0] || "");
        } catch (error) {
            console.error("ABゲームの問題の読み込みに失敗しました:", error);
            this.loadError = "読み込みに失敗しました。通信状況を確認してください。";
        } finally {
            this.loading = false;
        }
    },

    methods: {
        cityName(loc) {
            return CITY_NAMES[loc] || loc;
        },
        countOf(loc) {
            return this.questions.filter(q => q.location === loc).length;
        },
        // ■ゲーム側と同じ見方：data:やhttpで始まるものはそのまま、ファイル名なら /images/ABGames/ の中
        imageSrc(value) {
            if (!value) return "";
            return /^(data:|https?:|\/)/.test(value) ? value : `/images/ABGames/${value}`;
        },
        shortName(value) {
            if (!value) return "（なし）";
            return value.startsWith("data:") ? "あたらしくえらんだ写真" : value;
        },
        isChanged(q) {
            return FIELDS.some(key => JSON.stringify(q.draft[key]) !== JSON.stringify(q.original[key]));
        },
        // ■いま入力中の内容（draft）を、そのままゲームの画面で見る。開くたびに作り直す
        openPreview(q) {
            this.previewKey++;
            const side = this.sides[q.location];
            this.previewing = {
                location: q.location,
                draft: JSON.parse(JSON.stringify(q.draft)),
                sideText: side ? JSON.parse(JSON.stringify(side.draft)) : null
            };
        },
        toggleIcon(q, n) {
            const list = q.draft.showIcons;
            const at = list.indexOf(n);
            if (at >= 0) list.splice(at, 1);
            else list.push(n);
            list.sort((a, b) => a - b);
        },
        reset(q) {
            q.draft = pick(q.original);
            q.error = "";
        },
        // ■写真を縮小して（150KB以内）、そのままドキュメントに入れる（カードの写真と同じやり方）
        async pickImage(q, key, event) {
            const file = event.target.files && event.target.files[0];
            event.target.value = "";
            if (!file) return;
            q.error = "";
            try {
                const result = await compressCardImage(file);
                if (!result || !result.withinLimit) {
                    q.error = "写真が大きすぎて、小さくできませんでした。別の写真をえらんでください。";
                    return;
                }
                q.draft[key] = result.dataUrl;
            } catch (error) {
                console.error("写真の読み込みに失敗しました:", error);
                q.error = "写真を読み込めませんでした。";
            }
        },
        // ■選択肢の文言を、ドキュメント side-<街> に保存（無ければ作る。問題のドキュメントには触らない）
        async saveSide() {
            const side = this.side;
            if (!side) return;
            side.error = "";
            side.saving = true;
            try {
                await db.collection("abGameQuestions").doc(`side-${this.location}`).set({
                    kind: "side",
                    sideText: side.draft
                });
                side.original = pickSide(side.draft);
                side.draft = pickSide(side.draft);
                side.savedAt = Date.now();
            } catch (error) {
                console.error("選択肢の文言の保存に失敗しました:", error);
                side.error = "保存できませんでした。通信状況を確認してください。";
            } finally {
                side.saving = false;
            }
        },
        // ■？ボタンの説明の標準（空のときは、ゲームはこれを使う）
        defaultHelp(s) {
            const base = SIDE_TEXT[this.location] || SIDE_TEXT.hiratsuka;
            return (base[s] && base[s].help) || { title: "", body: "" };
        },
        sideImageSrc(s) {
            const d = this.side && this.side.draft[s].img;
            if (d) return d;
            const defaults = DEFAULT_SIDE_IMG[this.location] || DEFAULT_SIDE_IMG.hiratsuka;
            return defaults[s];
        },
        async pickSideImage(s, event) {
            const file = event.target.files && event.target.files[0];
            event.target.value = "";
            if (!file || !this.side) return;
            this.side.error = "";
            try {
                const result = await compressCardImage(file);
                if (!result || !result.withinLimit) {
                    this.side.error = "写真が大きすぎて、小さくできませんでした。別の写真をえらんでください。";
                    return;
                }
                this.side.draft[s].img = result.dataUrl;
            } catch (error) {
                console.error("写真の読み込みに失敗しました:", error);
                this.side.error = "写真を読み込めませんでした。";
            }
        },
        resetSide() {
            if (!this.side) return;
            this.side.draft = pickSide(this.side.original);
            this.side.error = "";
        },
        async save(q) {
            q.error = "";
            const d = q.draft;
            if (!d.bComment.trim()) { q.error = "問題の一言が空です。"; return; }
            if (!d.comment.trim()) { q.error = "正解したあとの説明が空です。"; return; }
            if (!(d.order >= 1)) { q.error = "順番は1以上の数字にしてください。"; return; }
            q.saving = true;
            try {
                // ■update なので、その間に問題が消えていたら失敗する（消えた問題を作り直してしまわない）
                const fields = {};
                FIELDS.forEach(key => { fields[key] = d[key]; });
                await db.collection("abGameQuestions").doc(q.id).update(fields);
                q.original = pick(fields);
                q.draft = pick(fields);
                q.savedAt = Date.now();
            } catch (error) {
                console.error("ABゲームの問題の保存に失敗しました:", error);
                q.error = "保存できませんでした。問題が消えているか、通信に失敗しました。";
            } finally {
                q.saving = false;
            }
        }
    }
};
</script>
