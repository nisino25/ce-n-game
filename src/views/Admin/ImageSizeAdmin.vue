<template>
    <!-- ■システム内の画像を、大きい順に並べて、指定のサイズより大きいものに印（⚠）を付ける管理画面。見るだけ（DBは書き換えない）
         タブ：画像ファイル／いきものカード／ABゲームの問題の写真 -->
    <div class="min-h-screen bg-slate-100 text-left">
        <header ref="pageHeader" class="sticky top-0 z-20 border-b border-slate-300 bg-white/95 backdrop-blur">
            <div class="mx-auto max-w-5xl px-4 py-3">
                <div class="flex items-center justify-between gap-3">
                    <div>
                        <h1 class="text-lg font-black text-slate-800 md:text-xl">画像のサイズ一覧</h1>
                        <p class="text-[11px] text-slate-500">更新日：{{ generatedLabel }}（ファイルの一覧を作った日時）</p>
                    </div>
                    <button class="rounded-lg border border-slate-400 bg-white px-3 py-1.5 text-sm font-bold hover:bg-slate-100" @click="$router.back()">もどる</button>
                </div>
                <div class="mt-2 flex flex-wrap gap-2">
                    <button
                        v-for="t in tabs"
                        :key="t.key"
                        type="button"
                        class="rounded-full border px-4 py-1.5 text-sm font-bold transition"
                        :class="tab === t.key ? 'border-emerald-700 bg-emerald-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'"
                        @click="openTab(t.key)"
                    >
                        {{ t.label }}<span v-if="rowsOf(t.key) && (t.key !== 'unused' || baseLoaded)" class="ml-1 opacity-80">（{{ rowsOf(t.key).length }}）</span>
                    </button>
                </div>
            </div>
        </header>

        <main class="mx-auto max-w-5xl space-y-3 px-4 py-4">
            <div class="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-slate-700">
                <p class="font-black text-emerald-800">画像をアップするときの基準</p>
                <ul class="mt-1 list-disc pl-5">
                    <li>画像ファイル・ABゲームの写真：<b>1枚 200KB まで</b>（長い辺は 1200px くらいまで。写真は JPG）</li>
                    <li>いきものカードの写真：<b>1枚 150KB まで</b></li>
                </ul>
            </div>

            <p class="text-xs text-slate-500">{{ currentTab.note }}</p>

            <div class="flex flex-wrap items-center gap-3 rounded-xl border border-slate-300 bg-white p-3">
                <label class="text-sm font-bold text-slate-700">この大きさより大きいと ⚠（KB）</label>
                <input v-model.number="thresholds[tab]" type="number" min="1" class="w-28 rounded-lg border border-slate-300 p-1.5 text-sm">
                <span class="text-sm text-slate-600">
                    <b>{{ rows.length }}</b>枚 ／ 合計 <b>{{ totalLabel }}</b> ／ ⚠ <b class="text-red-600">{{ flaggedCount }}</b>枚
                </span>
                <label v-if="tab === 'cards'" class="ml-auto flex items-center gap-1 text-sm text-slate-700">
                    <input v-model="onlyLibrary" type="checkbox"> 図鑑に出ているものだけ
                </label>
                <label class="flex items-center gap-1 text-sm text-slate-700" :class="tab === 'cards' ? '' : 'ml-auto'">
                    <input v-model="onlyFlagged" type="checkbox"> ⚠だけ見る
                </label>
            </div>

            <p v-if="loading" class="py-10 text-center text-slate-500">よみこみ中…（写真の数が多いので、少し時間がかかります）</p>
            <p v-else-if="loadError" class="py-10 text-center font-bold text-red-600">{{ loadError }}</p>

            <div v-else class="rounded-xl border border-slate-300 bg-white [overflow-x:clip]">
                <table class="w-full text-sm">
                    <thead class="text-left text-xs text-slate-600">
                        <tr>
                            <th class="sticky z-10 bg-emerald-50 px-3 py-2" :style="{ top: headerH + 'px' }">写真</th>
                            <th class="sticky z-10 bg-emerald-50 px-3 py-2" :style="{ top: headerH + 'px' }">{{ currentTab.nameLabel }}</th>
                            <th class="sticky z-10 bg-emerald-50 px-3 py-2" :style="{ top: headerH + 'px' }">{{ currentTab.subLabel }}</th>
                            <template v-if="tab === 'cards'">
                                <th class="sticky z-10 bg-emerald-50 whitespace-nowrap px-3 py-2" :style="{ top: headerH + 'px' }">アップした人</th>
                                <th class="sticky z-10 bg-emerald-50 whitespace-nowrap px-3 py-2" :style="{ top: headerH + 'px' }">いつ</th>
                                <th class="sticky z-10 bg-emerald-50 whitespace-nowrap px-3 py-2" :style="{ top: headerH + 'px' }">図鑑</th>
                            </template>
                            <th class="sticky z-10 bg-emerald-50 whitespace-nowrap px-3 py-2 text-right" :style="{ top: headerH + 'px' }">サイズ</th>
                            <th class="sticky z-10 bg-emerald-50 whitespace-nowrap px-3 py-2" :style="{ top: headerH + 'px' }">フラグ</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="row in shownRows"
                            :key="row.key"
                            class="cursor-pointer border-t border-slate-100 hover:bg-emerald-50"
                            :class="isFlagged(row) ? 'bg-red-50' : ''"
                            @click="openPreview(row)"
                        >
                            <td class="px-3 py-1.5">
                                <img v-if="row.src" :src="row.src" loading="lazy" class="h-10 w-10 rounded border border-slate-200 bg-white object-cover" alt="">
                                <span v-else class="flex h-10 w-10 items-center justify-center rounded border border-dashed border-slate-300 text-[10px] text-slate-400">なし</span>
                            </td>
                            <td class="px-3 py-1.5 break-all">{{ row.name }}</td>
                            <td class="px-3 py-1.5 text-xs text-slate-500 break-all">{{ row.sub }}</td>
                            <template v-if="tab === 'cards'">
                                <td class="whitespace-nowrap px-3 py-1.5 text-xs">{{ row.owner }}</td>
                                <td class="whitespace-nowrap px-3 py-1.5 text-xs text-slate-500">{{ row.when }}</td>
                                <td class="whitespace-nowrap px-3 py-1.5 text-xs font-bold" :class="row.library ? 'text-emerald-700' : 'text-slate-400'">{{ row.library ? "出ている" : "出ていない" }}</td>
                            </template>
                            <td class="whitespace-nowrap px-3 py-1.5 text-right tabular-nums">{{ kb(row.bytes) }} KB</td>
                            <td class="whitespace-nowrap px-3 py-1.5 font-bold text-red-600">{{ isFlagged(row) ? "⚠ 大きい" : "" }}</td>
                        </tr>
                        <tr v-if="!shownRows.length">
                            <td :colspan="tab === 'cards' ? 8 : 5" class="px-3 py-8 text-center text-slate-400">該当する画像はありません</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p class="text-[11px] text-slate-500">カード・ABゲームの写真は、この画面を開いた時点のDBの内容です。ファイルの一覧は、画像を足したあとに作り直しが必要です</p>
            <p class="text-[11px] text-slate-400">※ 見るだけの画面です。画像の差し替え・削除はできません。ファイルの一覧は、<code>node scripts/gen-image-list.js</code> で作り直します（画像を足したあとに実行）。</p>
        </main>

        <!-- ■クリックした画像のプレビュー -->
        <div v-if="previewRow" class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" @click.self="previewRow = null">
            <div class="max-h-full w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-4 shadow-xl">
                <div class="mb-2 flex items-start justify-between gap-3">
                    <p class="break-all text-sm font-bold text-slate-800">{{ previewRow.name }}</p>
                    <button type="button" class="flex-none rounded-lg border border-slate-400 bg-white px-3 py-1 text-sm font-bold hover:bg-slate-100" @click="previewRow = null">とじる</button>
                </div>
                <div class="flex min-h-[10rem] items-center justify-center rounded-xl bg-slate-100 p-2">
                    <img v-if="previewRow.src" :src="previewRow.src" class="max-h-[60vh] max-w-full object-contain" alt="" @load="onPreviewLoad">
                    <p v-else class="px-4 text-center text-sm text-slate-500">この画像は、プログラムの中のファイルなので、ここでは表示できません（サイトの画面には配られません）</p>
                </div>
                <p class="mt-2 text-sm text-slate-700">
                    サイズ：<b>{{ kb(previewRow.bytes) }} KB</b>
                    <span v-if="previewDims" class="ml-3">ピクセル数：<b>{{ previewDims }}</b></span>
                    <span v-if="isFlagged(previewRow)" class="ml-2 font-bold text-red-600">⚠ 大きい</span>
                </p>
                <p v-if="previewRow.owner" class="mt-1 text-xs text-slate-600">アップした人：{{ previewRow.owner }} ／ いつ：{{ previewRow.when }} ／ 図鑑：{{ previewRow.library ? "出ている" : "出ていない" }}</p>
                <p class="mt-1 break-all text-xs text-slate-500">{{ previewRow.sub }}</p>
            </div>
        </div>
    </div>
</template>

<script>
import db from "@/firebase.js";
import imageList from "@/data/imageList.json";

const TABS = [
    { key: "files", label: "画像ファイル", nameLabel: "ファイル", subLabel: "使われているか", note: "public／src の中の画像ファイル（いきものカード以外のすべて）。大きい順" },
    { key: "unused", label: "使われていない", nameLabel: "ファイル", subLabel: "理由", note: "どこからも使われていない画像ファイル（ファイル名がプログラム・DBに出てこないもの）。大きい順。名前を組み立てて使っている場合もあるので、消す前に確認してください" },
    { key: "cards", label: "いきものカード", nameLabel: "名前", subLabel: "場所", note: "いきものカードの写真（DBに入っているもの＋ファイルのもの）。大きい順。保存時は150KB以内に縮小する決まり" },
    { key: "ab", label: "ABゲームの問題の写真", nameLabel: "問題・種類", subLabel: "場所", note: "ABゲームの問題ごとの写真（ファイル名で指定のものと、管理画面で差し替えたもの）。大きい順" }
];

// ■data URL（data:image/…;base64,…）の、元のバイト数
function dataUrlBytes(value) {
    const comma = value.indexOf(",");
    const body = value.slice(comma + 1);
    const pad = body.endsWith("==") ? 2 : body.endsWith("=") ? 1 : 0;
    return Math.floor(body.length * 3 / 4) - pad;
}

export default {
    name: "ImageSizeAdmin",

    data() {
        return {
            tabs: TABS,
            tab: "files",
            thresholds: { files: 200, unused: 200, cards: 150, ab: 200 },
            onlyFlagged: false,
            onlyLibrary: false,
            loading: false,
            loadError: "",
            cardDocs: null, // cards（名前・ファイルの画像）
            cardImages: null, // cardImages（DBの写真）
            abDocs: null, // abGameQuestions
            baseLoaded: false,
            headerH: 0, // 上に固定しているヘッダーの高さ（表の見出しを、その下に固定するため）
            previewRow: null,
            previewDims: ""
        };
    },

    computed: {
        currentTab() {
            return TABS.find(t => t.key === this.tab);
        },
        // ■DB側が指しているファイル名（「使われているか」の判定に足す）
        dbNames() {
            const names = new Set();
            (this.abDocs || []).forEach(d => {
                [d.imgB, d.qaImage].forEach(v => { if (typeof v === "string" && v && !v.startsWith("data:")) names.add(v.split("/").pop()); });
            });
            (this.cardDocs || []).forEach(d => {
                if (typeof d.image === "string" && d.image && !d.image.startsWith("data:")) names.add(d.image.split("/").pop());
            });
            return names;
        },
        fileRows() {
            return imageList.files.map(f => {
                const base = f.path.split("/").pop();
                let sub = "使われている";
                if (f.used === "pattern") sub = "使われている（番号などで指定）";
                else if (f.used === "pwa") sub = "使われている（ホーム画面・ブラウザ用のアイコン。ビルドが自動で組み込む）";
                else if (f.used === "lib") sub = "アバター作成ライブラリの元データ（サイトには配られない）";
                else if (f.used === "no") sub = this.dbNames.has(base) ? "使われている（DBが指定）" : "名前が出てこない（未使用か、組み立てて指定の可能性）";
                return { key: f.path, name: f.path, sub, unused: f.used === "no" && !this.dbNames.has(base), bytes: f.bytes, src: f.path.startsWith("public/") ? "/" + f.path.replace(/^public\//, "") : "" };
            });
        },
        cardRows() {
            if (!this.cardDocs || !this.cardImages) return null;
            const rows = [];
            this.cardDocs.forEach(card => {
                const data = this.cardImages[card.id];
                // ■だれが・いつ・図鑑に出ているか（スキャンのカードは発見者。管理画面で登録したものは運営）
                const ms = card.createdAt && card.createdAt.toMillis ? card.createdAt.toMillis() : 0;
                const extra = {
                    owner: card.source === "scan" ? (card.ownerName || "（名前なし）") : "運営（管理画面で登録）",
                    scan: card.source === "scan",
                    whenMs: ms,
                    when: ms ? new Date(ms).toLocaleString("ja-JP", { year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "（記録なし）",
                    library: card.published === true
                };
                if (data) {
                    rows.push({ key: card.id, name: card.name || card.id, sub: "DB（cardImages）", bytes: dataUrlBytes(data), src: data, ...extra });
                } else if (typeof card.image === "string" && card.image && !card.image.startsWith("data:")) {
                    const file = imageList.files.find(f => f.path === "public" + card.image);
                    rows.push({ key: card.id, name: card.name || card.id, sub: "ファイル（" + card.image + "）", bytes: file ? file.bytes : 0, src: card.image, ...extra });
                }
            });
            return rows;
        },
        abRows() {
            if (!this.abDocs) return null;
            const rows = [];
            this.abDocs.forEach(d => {
                [["imgB", "問題の写真"], ["qaImage", "正解後の写真"]].forEach(([key, label]) => {
                    const v = d[key];
                    if (typeof v !== "string" || !v) return;
                    if (v.startsWith("data:")) {
                        rows.push({ key: d.id + key, name: d.id + "／" + label, sub: "DB（差し替えた写真）", bytes: dataUrlBytes(v), src: v });
                    } else {
                        const file = imageList.files.find(f => f.path.endsWith("/ABGames/" + v));
                        rows.push({ key: d.id + key, name: d.id + "／" + label, sub: "ファイル（" + v + "）", bytes: file ? file.bytes : 0, src: "/images/ABGames/" + v });
                    }
                });
            });
            return rows;
        },
        // ■いまのタブの行（大きい順）
        rows() {
            const list = this.rowsOf(this.tab) || [];
            return list.slice().sort((a, b) => b.bytes - a.bytes);
        },
        shownRows() {
            let list = this.rows;
            if (this.onlyFlagged) list = list.filter(r => this.isFlagged(r));
            if (this.tab === "cards" && this.onlyLibrary) list = list.filter(r => r.library);
            return list;
        },
        // ■ファイルの一覧を作った日時（node scripts/gen-image-list.js を動かした時刻）
        generatedLabel() {
            const t = imageList.generatedAt ? new Date(imageList.generatedAt) : null;
            return t ? t.toLocaleString("ja-JP", { year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "（記録なし）";
        },
        flaggedCount() {
            return this.rows.filter(r => this.isFlagged(r)).length;
        },
        totalLabel() {
            const total = this.rows.reduce((sum, r) => sum + r.bytes, 0);
            return (total / 1024 / 1024).toFixed(1) + " MB";
        }
    },

    async mounted() {
        this.measureHeader();
        window.addEventListener("resize", this.measureHeader);
        await this.loadBase();
    },

    beforeUnmount() {
        window.removeEventListener("resize", this.measureHeader);
    },

    methods: {
        measureHeader() {
            const el = this.$refs.pageHeader;
            if (el) this.headerH = Math.floor(el.getBoundingClientRect().height);
        },
        openPreview(row) {
            this.previewDims = "";
            this.previewRow = row;
        },
        onPreviewLoad(event) {
            this.previewDims = event.target.naturalWidth + "×" + event.target.naturalHeight;
        },
        kb(bytes) {
            return (bytes / 1024).toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
        },
        isFlagged(row) {
            return row.bytes > (Number(this.thresholds[this.tab]) || 0) * 1024;
        },
        rowsOf(key) {
            if (key === "files") return this.fileRows;
            if (key === "unused") return this.fileRows.filter(r => r.unused);
            if (key === "cards") return this.cardRows;
            return this.abRows;
        },
        // ■名前のためのデータ（cards・abGameQuestions）は小さいので、最初に読む
        async loadBase() {
            try {
                const [cards, ab] = await Promise.all([
                    db.collection("cards").get(),
                    db.collection("abGameQuestions").get()
                ]);
                this.cardDocs = cards.docs.map(d => ({ id: d.id, ...d.data() }));
                this.abDocs = ab.docs.filter(d => !d.id.startsWith("side-")).map(d => ({ id: d.id, ...d.data() }));
                this.baseLoaded = true;
            } catch (error) {
                console.error("画像の一覧の読み込みに失敗しました:", error);
                this.loadError = "読み込みに失敗しました。通信状況を確認してください。";
            }
        },
        // ■いきものカードのタブを開いたときだけ、写真（cardImages）を読む（数が多く重いため）
        async openTab(key) {
            this.tab = key;
            this.$nextTick(this.measureHeader);
            if (key === "cards" && !this.cardImages && !this.loading) {
                this.loading = true;
                try {
                    const snap = await db.collection("cardImages").get();
                    const map = {};
                    snap.docs.forEach(d => { const v = d.data().image; if (typeof v === "string" && v) map[d.id] = v; });
                    this.cardImages = map;
                } catch (error) {
                    console.error("カードの写真の読み込みに失敗しました:", error);
                    this.loadError = "カードの写真を読み込めませんでした。";
                } finally {
                    this.loading = false;
                }
            }
        }
    }
};
</script>
