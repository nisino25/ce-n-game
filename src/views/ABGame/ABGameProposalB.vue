<template>
    <!-- ■embedded（モーダルの中で遊ぶ）のときは、画面いっぱいにせず、まわりの余白だけにする -->
    <div class="flex justify-center" :class="embedded ? 'px-2 py-3' : 'min-h-screen bg-[#f4f1e8] px-4 py-8'">
        <div class="w-full max-w-2xl">

            <!-- Header -->
            <header class="flex items-center justify-between mb-5">
                <h1 class="text-xl font-bold text-emerald-900 tracking-wide">
                    {{ cityLabel }} かんきょうチャレンジ
                </h1>
                <div v-if="phase === 'question' || phase === 'correct'" class="bg-emerald-800 text-white text-sm font-bold px-3 py-1 rounded-full whitespace-nowrap">
                    Q. {{ progressIndex }} / {{ questions.length }}
                </div>
            </header>

            <!-- Impact meters -->
            <div v-if="phase !== 'intro'" class="grid grid-cols-2 gap-3 mb-6">
                <div class="bg-white rounded-2xl p-3 shadow-sm border border-sky-100">
                    <div class="text-xs font-bold text-sky-700 mb-1">{{ sideText.A.meter }}</div>
                    <div class="h-2.5 bg-sky-100 rounded-full overflow-hidden">
                        <div class="h-full bg-sky-500 rounded-full transition-all duration-500" :style="{ width: impactAPercent + '%' }"></div>
                    </div>
                </div>
                <div class="bg-white rounded-2xl p-3 shadow-sm border border-emerald-100">
                    <div class="text-xs font-bold text-emerald-700 mb-1">{{ sideText.C.meter }}</div>
                    <div class="h-2.5 bg-emerald-100 rounded-full overflow-hidden">
                        <div class="h-full bg-emerald-500 rounded-full transition-all duration-500" :style="{ width: impactCPercent + '%' }"></div>
                    </div>
                </div>
            </div>

            <!-- Intro -->
            <div v-if="phase === 'intro'" class="bg-white rounded-3xl shadow-md p-8 text-center">
                <img src="/images/ABGames/seibi_top.jpg" class="w-full max-w-sm mx-auto rounded-2xl mb-5">
                <template v-if="challenge">
                    <p class="text-emerald-900 font-bold text-lg mb-1">かんきょうを なおそう！</p>
                    <p class="text-gray-600 text-sm mb-1">{{ questions.length || questionCount }}もん、<b>ぜんぶ 1かいで</b> あてたら せいこう！</p>
                    <p class="text-gray-600 text-sm mb-6">せいこうすると、この ばしょが いきものの すめる ところに なおるよ。</p>
                </template>
                <template v-else>
                    <p class="text-emerald-900 font-bold text-lg mb-1">{{ cityLabel }}の2つのかんきょう問題</p>
                    <p class="text-gray-600 text-sm mb-6">出てくる取り組みが、どっちの問題を解決するかを選んでいこう！</p>
                </template>
                <p v-if="loadError" class="text-red-600 text-sm mb-4">{{ loadError }}</p>
                <button
                    class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-lg px-10 py-3 rounded-2xl shadow-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    :disabled="loading || !questions.length"
                    @click="start"
                >
                    {{ loading ? "よみこみ中…" : "はじめる" }}
                </button>
            </div>

            <!-- Question / Correct -->
            <div v-else-if="phase === 'question' || phase === 'correct'">

                <div class="bg-white rounded-2xl shadow-sm p-4 mb-5 flex flex-col sm:flex-row gap-4 items-center">
                    <div class="flex-none w-44 sm:w-52">
                        <img :src="abImage(currentQuestion.imgB)" class="w-44 h-44 sm:w-52 sm:h-52 object-cover rounded-xl mx-auto">
                        <p v-if="currentQuestion.imgBCredit" class="mt-1 text-[10px] leading-tight text-gray-500 text-center sm:text-left">提供：{{ currentQuestion.imgBCredit }}</p>
                    </div>
                    <p class="text-gray-800 text-sm leading-relaxed">{{ currentQuestion.bComment }}</p>
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div class="relative">
                        <button
                            class="choice-card w-full border-sky-200 bg-sky-50"
                            :class="choiceClass('A')"
                            :disabled="phase === 'correct'"
                            @click="choose('A')"
                        >
                            <img :src="abImage(sideText.A.img)" class="w-full h-40 object-cover rounded-xl mb-1">
                            <p v-if="sideText.A.credit" class="mb-1 text-[10px] leading-tight text-gray-500 text-left">提供：{{ sideText.A.credit }}</p>
                            <span class="font-bold text-sky-800 text-sm">{{ sideText.A.choice }}</span>
                        </button>
                        <button class="help-button" :aria-label="sideText.A.choice + 'って？'" @click="helpSide = 'A'">？</button>
                    </div>
                    <div class="relative">
                        <button
                            class="choice-card w-full border-emerald-200 bg-emerald-50"
                            :class="choiceClass('C')"
                            :disabled="phase === 'correct'"
                            @click="choose('C')"
                        >
                            <img :src="abImage(sideText.C.img)" class="w-full h-40 object-cover rounded-xl mb-1">
                            <p v-if="sideText.C.credit" class="mb-1 text-[10px] leading-tight text-gray-500 text-left">提供：{{ sideText.C.credit }}</p>
                            <span class="font-bold text-emerald-800 text-sm">{{ sideText.C.choice }}</span>
                        </button>
                        <button class="help-button" :aria-label="sideText.C.choice + 'って？'" @click="helpSide = 'C'">？</button>
                    </div>
                </div>

                <p v-if="hint" class="text-center text-rose-600 font-bold text-sm mt-3">
                    {{ hint }}
                </p>

                <transition name="fade-up">
                    <div v-if="phase === 'correct'" class="bg-white rounded-2xl shadow-md p-5 mt-5">
                        <div class="flex items-center gap-2 mb-3">
                            <span class="bg-emerald-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">正解！</span>
                        </div>
                        <div class="flex flex-col sm:flex-row gap-4 sm:items-start mb-4">
                            <div class="flex-none w-52 sm:w-64 mx-auto sm:mx-0">
                                <img :src="abImage(currentQuestion.qaImage)" class="w-52 h-52 sm:w-64 sm:h-64 object-contain bg-white rounded-xl">
                                <p v-if="currentQuestion.qaCredit" class="mt-1 text-[10px] leading-tight text-gray-500 text-center sm:text-left">提供：{{ currentQuestion.qaCredit }}</p>
                            </div>
                            <!-- 長い説明は、枠を固定して、文字だけスクロールする。枠とスクロールバーを出して、スクロールできることがわかるようにする -->
                            <div class="explain-scroll w-full sm:flex-1 min-w-0 h-40 overflow-y-scroll border-2 border-emerald-600 rounded-xl bg-white p-3">
                                <p class="text-gray-700 text-sm leading-relaxed" v-html="currentQuestion.comment"></p>
                            </div>
                        </div>
                        <!-- ■正解のサマリー（管理画面で入れる。空のときは出さない） -->
                        <div v-if="currentQuestion.summary" class="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                            <p class="mb-1 text-xs font-bold text-emerald-700">まとめ</p>
                            <p class="whitespace-pre-line text-sm leading-relaxed text-gray-800">{{ currentQuestion.summary }}</p>
                        </div>
                        <div class="flex flex-wrap gap-2 justify-center mb-4">
                            <img
                                v-for="n in currentQuestion.showIcons"
                                :key="n"
                                :src="`/images/ABGames/SDGs${n}.png`"
                                class="w-10 h-10 rounded-md sdgs-pop"
                            >
                        </div>
                        <div class="text-center">
                            <button
                                ref="nextButton"
                                class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-8 py-2.5 rounded-xl shadow-sm transition-colors"
                                @click="next"
                            >
                                次へ
                            </button>
                        </div>
                    </div>
                </transition>
            </div>

            <!-- Finished -->
            <div v-else class="bg-white rounded-3xl shadow-md p-8 text-center">
                <!-- ■チャレンジ（陣取りゲームの黒いマス）：全部1回で正解なら成功 -->
                <template v-if="challenge">
                    <p class="font-bold text-2xl mb-2" :class="challengeSuccess ? 'text-emerald-700' : 'text-rose-600'">
                        {{ challengeSuccess ? 'せいこう！' : 'ざんねん…' }}
                    </p>
                    <p class="text-gray-600 text-sm mb-6">
                        {{ questions.length }}もん中 {{ firstTryCorrect }}もん、1かいで せいかいしたよ。<br>
                        <template v-if="challengeSuccess">かんきょうを なおせたよ！</template>
                        <template v-else>ぜんぶ 1かいで あてないと せいこうに ならないよ。つぎは がんばろう！</template>
                    </p>
                    <button
                        class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-lg px-10 py-3 rounded-2xl shadow-md transition-colors"
                        @click="goNextStage"
                    >
                        ゲームに もどる
                    </button>
                </template>

                <template v-else>
                    <p class="text-emerald-900 font-bold text-xl mb-2">おわり！よく考えてくれたね。</p>
                    <p class="text-gray-600 text-sm mb-5">
                        {{ sideText.A.result }} {{ correctCountA }}問 ／ {{ sideText.C.result }} {{ correctCountC }}問、解決に貢献したよ。
                    </p>
                    <div class="flex flex-wrap gap-2 justify-center mb-6">
                        <img
                            v-for="n in 17"
                            :key="n"
                            :src="`/images/ABGames/SDGs${n}.png`"
                            class="w-10 h-10 rounded-md"
                        >
                    </div>
                    <button
                        class="bg-orange-500 hover:bg-orange-600 text-white font-bold text-lg px-10 py-4 rounded-2xl shadow-md transition-colors"
                        @click="goNextStage"
                    >
                        NEXT STAGE<br>いきものを戻そう
                    </button>
                </template>
            </div>

        </div>

        <!-- ■選択肢の説明（？ボタン） -->
        <div v-if="helpSide" class="fixed inset-0 z-[4000] flex items-center justify-center bg-black/60 p-4" @click.self="helpSide = null">
            <div class="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
                <p class="mb-2 text-lg font-bold" :class="helpSide === 'A' ? 'text-sky-800' : 'text-emerald-800'">{{ helpText.title }}</p>
                <p class="text-sm leading-relaxed text-gray-700">{{ helpText.body }}</p>
                <button class="mt-4 w-full rounded-xl bg-emerald-600 py-2 font-bold text-white hover:bg-emerald-700" @click="helpSide = null">とじる</button>
            </div>
        </div>
    </div>
</template>

<script>
import db from "@/firebase.js";
import { KYOTO_QUESTIONS } from "./kyotoQuestions.js";

// ■画面に出す街の名前（「ひらつか」「くしろ」）
const CITY_LABELS = { hiratsuka: "ひらつか", kushiro: "くしろ", kyoto: "きょうと" };

// ■街ごとの選択肢の名前（A・C）。平塚は海ごみ対策・里山再生、釧路はエネルギー・ごみのポイ捨て対策
const SIDE_TEXT = {
    hiratsuka: {
        A: { meter: "🏖️ 海ごみ対策", choice: "すいがら・海ごみ", result: "海ごみ対策", img: "/images/ABGames/env1.jpg" },
        C: { meter: "⛰️ 里山再生", choice: "里山のくらし", result: "里山再生", img: "/images/ABGames/env2.jpg" },
    },
    kushiro: {
        A: {
            meter: "⚡ 自然を壊さないエネルギー", choice: "自然を壊さないエネルギー", result: "自然を壊さないエネルギー",
            img: "/images/ABGames/kushiro/env1.jpg",
            help: {
                title: "【自然を壊さないエネルギー】",
                body: "湿原の自然を壊して作られるメガソーラーが問題になっているよ。ここにはシマフクロウなどの希少ないきものが住んでいるのに、たいせつなすみかを追われたり、エサがなくなって、もっと少なくなってしまうよ。これ以上メガソーラーを増やさないためにどうすればいい？",
            },
        },
        C: {
            meter: "🗑️ ごみのポイ捨て対策", choice: "ごみのポイ捨て対策", result: "ごみのポイ捨て対策",
            img: "/images/ABGames/kushiro/env2.jpg",
            help: {
                title: "【ごみのポイ捨て】",
                body: "湿原の中にごみをポイ捨てする人があとをたたないよ。観光客やトラックの運転手など、遠くから来た人たちが、湿原に住むいきものや地域に住む人をくるしめているよ。日本で一番大きな、自然豊かな湿原を守るためには、みんなの行動が一番大切だよ。",
            },
        },
    },
    // 京都：海ごみ（A）と、里山（C）。説明は、画面の？ボタンで出す
    kyoto: {
        A: {
            meter: "🏖️ 海ごみ対策", choice: "海ごみ対策", result: "海ごみ対策",
            img: "/images/ABGames/kyoto/env1.jpg",
            help: {
                title: "【海のプラスチックごみ】",
                body: "京都の海は日本海に面しているため、風の強い冬にたくさんの海ごみが打ち上げられるんだ。プラスチックごみや発泡スチロールなど、海外のごみまで流れきて困っているよ。どうすれば海ごみをへらすことができる？",
            },
        },
        C: {
            meter: "⛰️ 里山再生", choice: "里山再生", result: "里山再生",
            img: "/images/ABGames/kyoto/env2.jpg",
            help: {
                title: "【里山と文化】",
                body: "京都の夏のおまつり「五山送り火」は、山にたいまつで大きな文字や絵を描くのだけれど、山があれてきて、たいまつに使う「あかまつ」という木がかれ、草ぼうぼうになってしまい、毎年つづけていくのが大変になっているよ。里山の自然を守るためにどうすればいい？",
            },
        },
    },
};

export default {
    name: "ABGameProposalB",

    props: {
        // ■今の街（hiratsuka / kushiro）。その街の問題を使う。問題がまだ無い街は、平塚の問題を使う
        city: {
            type: String,
            default: "hiratsuka"
        },

        // ■地図画面のモーダル内で遊ぶ場合はtrue。終了時に遷移せずfinishイベントを出す
        embedded: {
            type: Boolean,
            default: false
        },

        // ■チャレンジモード（陣取りゲームの黒いマスをタップしたとき）：問題をランダムに questionCount 問えらび、
        //   「ぜんぶ1回で正解」なら成功。終了時に finish イベントで結果（success）を渡す
        challenge: {
            type: Boolean,
            default: false
        },
        questionCount: {
            type: Number,
            default: 2
        },

        // ■管理画面のプレビュー用：問題を渡すと、データベースを読まずに、その問題だけで遊べる（保存前の内容を確かめるため）
        previewQuestions: {
            type: Array,
            default: null
        },

        // ■プレビュー用：選択肢の文言（{ A: { meter, choice }, C: {...} }）。保存前の内容を確かめるため
        previewSideText: {
            type: Object,
            default: null
        }
    },

    emits: ["finish", "start"],

    data() {
        return {
            // ■元ロジック（ABGame.vue / index10.html）の内容をベースに、
            // 操作感とレイアウトだけを見直した別案。既存のABGame.vueは変更していない
            // 問題はFirestoreの abGameQuestions コレクションから取得する（order順）
            questions: [],
            loading: true,
            loadError: "",

            qIndex: -1,
            sideOverride: {}, // 管理画面で直した、選択肢の文言（{ A: { meter, choice }, C: {...} }）
            helpSide: null, // ？ボタンで説明を開いている選択肢（A / C）
            // ■？ボタンの説明（もとのABゲームの文章をそのまま使う。変えない）
            helps: {
                A: {
                    title: "すいがらは海もよごしてる",
                    body: "湘南海岸に多いのは「たばこのすいがらごみ」。たばこは人の健康に害をおよぼすけど、海ごみになったら、マイクロプラスチックになったり、有毒なものを出して、たくさんの生き物たちに悪い影響を与えてしまうよ。どうすればいい？"
                },
                C: {
                    title: "里山のくらしに元気を取り戻そう",
                    body: "平塚市の西側には里山が広がっているよ。湧き水や谷戸（谷あい）からの豊かな水を使って水田が広がっていたよ。しかし、最近では農家さんが減ってしまったため、里山の樹木が竹林に変わったり、手入れされなくなった畑や水田が草ぼうぼうになってしまっているよ。人と自然で成り立つ里山の環境は、農家さんのようにずっと住み続ける人が必要なんだ。"
                }
            },
            phase: "intro", // intro | question | correct | finished

            selectedSide: null,
            wrongSide: null,
            hint: "",

            correctCountA: 0,
            correctCountC: 0,

            // ■チャレンジ用：1回で正解できた問題の数／いまの問題でまちがえたか
            firstTryCorrect: 0,
            missedThis: false
        };
    },

    async mounted() {
        // ■プレビューのときは、渡された問題をそのまま使う
        if (this.previewQuestions) {
            this.sideOverride = this.previewSideText || {};
            this.questions = this.previewQuestions.slice().sort((a, b) => a.order - b.order);
            this.loading = false;
            return;
        }
        // ■選択肢の文言を直してあれば、それを使う（無い・読めないときは、コードの中のもの）
        try {
            const sideDoc = await db.collection("abGameQuestions").doc(`side-${this.city}`).get();
            if (sideDoc.exists) this.sideOverride = sideDoc.data().sideText || {};
        } catch (error) {
            console.error("選択肢の文言を読めませんでした。標準の文言を使います:", error);
        }
        try {
            // ■京都の問題は、Firestoreにあればそれを使う（管理画面で直せる）。無いときは、コードの中のもの（kyotoQuestions.js）
            let kyotoDocs = [];
            if (this.city === "kyoto") {
                try {
                    const kyotoSnap = await db.collection("abGameQuestions").where("location", "==", "kyoto").get();
                    kyotoDocs = kyotoSnap.docs.map(doc => doc.data());
                } catch (error) {
                    console.error("京都の問題をFirestoreから読めませんでした。コードの中のものを使います:", error);
                }
            }
            if (this.city === "kyoto") {
                const source = kyotoDocs.length ? kyotoDocs : KYOTO_QUESTIONS;
                this.questions = source.slice().sort((a, b) => a.order - b.order);
            } else {
                let snapshot = await db.collection("abGameQuestions")
                    .where("location", "==", this.city)
                    .get();
                // ■その街の問題がまだ無いときは、平塚の問題を使う（今までどおり）
                if (snapshot.empty && this.city !== "hiratsuka") {
                    snapshot = await db.collection("abGameQuestions")
                        .where("location", "==", "hiratsuka")
                        .get();
                }
                this.questions = snapshot.docs
                    .map(doc => doc.data())
                    .sort((a, b) => a.order - b.order);
            }

            // ■チャレンジのときは、問題をランダムに questionCount 問だけえらぶ
            if (this.challenge) {
                this.questions = this.questions
                    .map(question => ({ question, key: Math.random() }))
                    .sort((a, b) => a.key - b.key)
                    .slice(0, this.questionCount)
                    .map(item => item.question);
            }

            if (!this.questions.length) {
                this.loadError = "問題が見つかりませんでした。";
            }
        } catch (error) {
            console.error("ABゲームの問題の取得に失敗しました:", error);
            this.loadError = "問題の読み込みに失敗しました。通信状況を確認してください。";
        } finally {
            this.loading = false;
        }
    },

    computed: {
        cityLabel() {
            return CITY_LABELS[this.city] || "";
        },
        // ■街（平塚・釧路）ごとの選択肢の名前。釧路は、釧路の選択肢（エネルギー・ごみのポイ捨て対策）
        //   上のメーターの文言（meter）と、写真の下の文言（choice）は、管理画面で直した内容（sideOverride）があればそちらを使う
        sideText() {
            const base = SIDE_TEXT[this.city] || SIDE_TEXT.hiratsuka;
            const merge = side => {
                const edited = (this.sideOverride && this.sideOverride[side]) || {};
                const result = { ...base[side] };
                if (edited.meter) result.meter = edited.meter;
                if (edited.choice) result.choice = edited.choice;
                if (edited.img) result.img = edited.img;
                return result;
            };
            return { A: merge("A"), C: merge("C") };
        },
        // ■？ボタンで開く説明。釧路の説明はまだないので、選択肢の名前だけ出す
        helpText() {
            if (this.city === "kushiro" || this.city === "kyoto") {
                const side = this.sideText[this.helpSide] || {};
                return side.help || { title: side.choice || "", body: "（この選択肢の説明は、まだ用意していません）" };
            }
            return this.helps[this.helpSide];
        },
        currentQuestion() {
            return this.questions[this.qIndex] || {};
        },

        progressIndex() {
            return this.qIndex + 1;
        },

        // ■チャレンジの成功：全部の問題を、1回で正解した
        challengeSuccess() {
            return this.questions.length > 0 && this.firstTryCorrect >= this.questions.length;
        },

        impactAPercent() {
            return Math.round((this.correctCountA / this.questions.length) * 100);
        },

        impactCPercent() {
            return Math.round((this.correctCountC / this.questions.length) * 100);
        }
    },

    methods: {
        // ■問題の写真：管理画面で差し替えた写真（data: など）はそのまま、ファイル名なら /images/ABGames/ の中
        abImage(value) {
            if (!value) return "";
            return /^(data:|https?:|\/)/.test(value) ? value : `/images/ABGames/${value}`;
        },

        start() {
            this.$emit("start");
            this.qIndex = 0;
            this.phase = "question";
        },

        choose(side) {
            if (this.phase !== "question") {
                return;
            }

            const q = this.questions[this.qIndex];

            if (side === q.correct) {
                this.selectedSide = side;
                this.phase = "correct";
                this.hint = "";
                if (!this.missedThis) this.firstTryCorrect++;

                if (side === "A") {
                    this.correctCountA++;
                } else {
                    this.correctCountC++;
                }

                // ■せいかいしたら、「次へ」ボタンが見えるところまでスクロール（説明が下に出るため）
                this.$nextTick(() => {
                    setTimeout(() => {
                        const button = this.$refs.nextButton;
                        if (button && button.scrollIntoView) button.scrollIntoView({ behavior: "smooth", block: "center" });
                    }, 300);
                });

                return;
            }

            this.wrongSide = side;
            this.missedThis = true;
            this.hint = "ちがうかも…もう一度読んでみよう！";

            setTimeout(() => {
                this.wrongSide = null;
            }, 400);
        },

        choiceClass(side) {
            return {
                "choice-correct": this.phase === "correct" && this.selectedSide === side,
                "choice-wrong": this.wrongSide === side
            };
        },

        next() {
            this.missedThis = false;
            this.selectedSide = null;
            this.hint = "";
            this.qIndex++;

            if (this.qIndex >= this.questions.length) {
                this.phase = "finished";
                return;
            }

            this.phase = "question";
        },

        goNextStage() {
            if (this.embedded) {
                // チャレンジのときは、成功したか（success）を渡す
                this.$emit("finish", { success: this.challengeSuccess, correct: this.firstTryCorrect, total: this.questions.length });
                return;
            }

            // ■地図（陣取りゲーム）側への統合は別対応予定。現時点ではモニタールームに戻すだけの仮動作
            this.$router.push({ name: "Home" });
        }
    }
};
</script>

<style scoped>
/* 説明文のスクロール枠：スクロールバーを常に出して、スクロールできることがわかるようにする */
.explain-scroll {
    scrollbar-gutter: stable;
}
.explain-scroll::-webkit-scrollbar {
    width: 14px;
}
.explain-scroll::-webkit-scrollbar-track {
    background: #d1fae5;
    border-left: 1px solid #6ee7b7;
}
.explain-scroll::-webkit-scrollbar-thumb {
    background: #059669;
    border-radius: 7px;
    border: 3px solid #d1fae5;
}
.help-button{
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    width: 1.75rem;
    height: 1.75rem;
    border-radius: 9999px;
    background: rgba(255,255,255,.95);
    border: 2px solid #94a3b8;
    font-size: 0.85rem;
    font-weight: 900;
    line-height: 1;
    color: #475569;
    box-shadow: 0 1px 4px rgba(0,0,0,.2);
}
.help-button:hover{
    background: #fef9c3;
}

.choice-card{
    border-width: 2px;
    border-radius: 1.25rem;
    padding: 0.9rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    cursor: pointer;
    transition: transform .15s ease, box-shadow .15s ease;
}

.choice-card:hover:not(:disabled){
    transform: translateY(-2px);
    box-shadow: 0 6px 14px rgba(0,0,0,.08);
}

.choice-card:disabled{
    cursor: default;
}

.choice-correct{
    outline: 3px solid #16a34a;
    box-shadow: 0 0 0 4px rgba(22,163,74,.2);
}

.choice-wrong{
    animation: shakeAnim .1s ease-in-out 3;
    outline: 3px solid #e11d48;
}

@keyframes shakeAnim{
    from { transform: translateX(0); }
    to { transform: translateX(-8px); }
}

.sdgs-pop{
    animation: popIn .3s ease-out;
}

@keyframes popIn{
    from { transform: scale(.4); opacity: 0; }
    to { transform: scale(1); opacity: 1; }
}

.fade-up-enter-active{
    transition: opacity .25s ease, transform .25s ease;
}

.fade-up-enter-from{
    opacity: 0;
    transform: translateY(8px);
}
</style>
