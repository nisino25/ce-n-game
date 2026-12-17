<template>
  <div class="wrap-whole-page">

    <div class="top-info absolute top-8 left-8 text-white text-lg font-bold z-10">
        <!-- ■訂正：ダンジョン出口 -->
        <div id="returnGate" @click="activateGate">
            ◉
            <div>{{ $t('ダンジョン出口', 'Dungeon exit') }}</div>
        </div>
    
        <!-- ■追加：他洞窟へのワープ -->
        <div id="forestWarpGate" @click="warpDungeon">
            ◉
            <div>{{ $t('他洞窟へのワープ', 'Warp to another cave') }}</div>
        </div>
    </div>

    <div ref="warp" class="warpEffect" id="warpEffect"></div>

    <!-- ■カギを読んでいる間は「確認中」と出す（0本と勘違いさせないため） -->
    <div id="result">{{ keysLoaded ? $t(selectedAreaInfo.name + 'のカギ：' + remainKeys + '本', selectedAreaInfo.nameEn + ' keys: ' + remainKeys) : $t('カギを確認中…', 'Checking keys…') }}</div>

    <!-- ■どのエリアのカギで宝箱を開けるか（初期値は最後に遊んだ洞窟のエリア） -->
    <div class="area-tabs">
        <button
            v-for="(info, id) in areas"
            :key="id"
            class="area-tab"
            :class="{ active: id === selectedArea, empty: !caveKeys[id] }"
            :style="{ '--area-color': info.keyColor }"
            :disabled="chestPhase !== 'idle'"
            @click="selectedArea = id"
        >
            <span class="area-key">🔑</span>
            {{ $t(info.name, info.nameEn) }}
            {{ caveKeys[id] ? caveKeys[id] + $t('本', ' keys') : $t('カギなし', 'No keys') }}
        </button>
    </div>

    <!-- ■宝箱：カギを差す → 回す → 錠前が外れる → フタが開いて光があふれる → カード登場 -->
    <div class="chest" :class="['phase-' + chestPhase, { 'no-key': keysLoaded && !remainKeys && chestPhase === 'idle' }]" @click="openChest">
        <div class="light-rays"></div>
        <div class="chest-glow"></div>
        <div class="base">
            <div class="inside"></div>
        </div>
        <div class="lid">
            <div class="lid-face lid-front"></div>
            <div class="lid-face lid-back"></div>
        </div>
        <div class="lock"></div>
        <svg class="key" viewBox="0 0 24 64" aria-hidden="true">
            <circle cx="12" cy="10" r="7.5" fill="none" stroke="#ffd84d" stroke-width="4"/>
            <rect x="10" y="17" width="4" height="42" rx="1" fill="#ffd84d"/>
            <rect x="14" y="45" width="7" height="4" fill="#ffd84d"/>
            <rect x="14" y="53" width="5" height="4" fill="#ffd84d"/>
        </svg>
        <span
            v-for="n in 14"
            :key="n"
            class="sparkle"
            :style="sparkleStyle(n)"
        ></span>
    </div>

    <!-- ■宝箱を開くボタン：文字ではなく、この大きなボタンを押してもらう -->
    <button v-if="chestPhase === 'idle' && remainKeys > 0" type="button" class="tap-hint" @click="openChest">
        👆 {{ $t('タップしてあけよう！', 'Tap to open!') }}
    </button>
    <!-- ■カギが0本のときは、開けられないことと、カギの取り方をはっきり出す（読み込み中は出さない） -->
    <div v-else-if="chestPhase === 'idle' && keysLoaded" class="no-key-banner">
        <p class="no-key-title">🔒 {{ $t('カギが0本です', 'No keys left') }}</p>
        <p class="no-key-sub">{{ $t('洞窟の中で カギを手に入れると、宝箱が開けられるよ', 'Find a key inside the cave to open the chest') }}</p>
    </div>

    <!-- ■陣取りゲームから直接来たときだけ：陣取りにもどるボタン -->
    <button v-if="fromDomination" type="button" class="back-domination" :disabled="chestPhase !== 'idle'" @click="backToDomination">
        🗺️ {{ $t('陣取りゲームにもどる', 'Back to the territory game') }}
    </button>

    <div class="flex gap-2 mt-4">
        <button @click="showCollection" class="px-3 py-1 bg-gray-200 rounded">{{ $t('カード一式', 'All cards') }}</button>
    </div>

    <!-- Card -->
    <div v-if="showOverlay" class="overlay">
        <div class="card" :style="{ backgroundImage: `url('/images/card/cardBack.png')` }">   
            <!-- ■生態系レベル -->
            <div class="eco-level">
                <img v-if="currentCard.group === '土'" src="/images/card/チームカラー（土・ブラウン）.png" class="team-color-bg" alt="土">
                <img v-else-if="currentCard.group === '水'" src="/images/card/チームカラー（水・ブルー）.png" class="team-color-bg" alt="水">
                <img v-else-if="currentCard.group === '風'" src="/images/card/チームカラー（風・ライトグリーン）.png" class="team-color-bg" alt="風">

                <img v-if="!currentCard.plant" :src="currentCard.level" alt="生態系レベル">
                <span>{{ $t('生態系レベル', 'Ecosystem level') }}</span>
            </div>

            <!-- ■上段 -->
            <div class="card-top">
            <div class="card-top-right">
                <!-- ■レア度 -->
                <div class="rarity">
                    <span>{{ $t('レア度', 'Rarity') }}</span>
                    <strong>{{ currentCard.rare }}</strong>
                </div>
                <!-- ■すみか -->
                <div class="habitat">
                    <span>{{ $t('すみか', 'Habitat') }}</span>
                    <img :src="currentCard.area2" alt="すみか">
                </div>
            </div>
            </div>

            <!-- ■生きもの画像 -->
            <div class="card-image">
                <img v-if="currentCard.icon" :src="currentCard.icon" :alt="currentCard.name">
                <div v-else class="no-image">🐾<span>{{ $t('画像じゅんび中', 'Preparing image') }}</span></div>
            </div>

            <!-- ■生きものの名前 -->
            <h2 class="card-name">{{ currentCard.name }}</h2>

            <!-- ■発見者 -->
            <div class="discoverer">{{ $t('発見者', 'Found by') }} {{ currentCard.owner }}</div>

            <!-- ■閉じるボタン（class="close-btn" を付与） -->
            <button class="close-btn" @click.stop="closeCard">{{ $t('閉じる', 'Close') }}</button>
        </div>    
    </div>

    <!-- ■獲得カード一覧 -->
    <div v-if="showBook" class="collection-modal" @click.self="closeCollection">
        <div class="collection-sheet">
            <header class="collection-head">
                <div>
                    <h2>{{ $t('獲得カード一覧', 'Card collection') }}</h2>
                    <p v-if="!collectionLoading">{{ filteredCollection.length }} / {{ collection.length }} {{ $t('枚 あつめたよ', 'collected') }}</p>
                </div>
                <button class="collection-close" :aria-label="$t('閉じる', 'Close')" @click="closeCollection">✕</button>
            </header>

            <!-- ★追加：フィルタコントロールエリア -->
            <div class="collection-filters">
                <!-- 盤面使用状況フィルタ -->
                <div class="filter-group">
                    <label>{{ $t('使用状況：', 'Status:') }}</label>
                    <select v-model="filterStatus">
                        <option value="all">{{ $t('すべて', 'All') }}</option>
                        <option value="unused">{{ $t('使っていない', 'Not in use') }}</option>
                        <option value="used">{{ $t('使っている', 'In use') }}</option>
                    </select>
                </div>
                <div class="filter-group">
                    <label>{{ $t('地域：', 'Area:') }}</label>
                    <select v-model="filterArea">
                        <option value="all">{{ $t('すべての地域', 'All areas') }}</option>
                        <option v-for="(info, id) in areas" :key="id" :value="id">
                            {{ $t(info.name, info.nameEn) }}
                        </option>
                    </select>
                </div>
            </div>

            <p v-if="collectionNotice" class="collection-notice">{{ collectionNotice }}</p>

            <div class="collection-body">
                <div v-if="collectionLoading" class="collection-grid">
                    <div v-for="n in 6" :key="n" class="skeleton-card"></div>
                </div>

                <div v-else-if="collection.length === 0" class="collection-empty">
                    <div class="empty-icon">🎁</div>
                    <p>{{ $t('まだカードがありません', 'No cards yet') }}</p>
                    <p class="sub">{{ $t('宝箱をあけて、カードをあつめよう！', 'Open chests to collect cards!') }}</p>
                </div>
                <!-- ★追加: フィルタ結果が0件の場合 -->
                <div v-else-if="filteredCollection.length === 0" class="collection-empty">
                    <div class="empty-icon">🔍</div>
                    <p>{{ $t('条件に合うカードがありません', 'No cards match') }}</p>
                    <p class="sub">{{ $t('フィルタの条件を変えてみてください', 'Try changing the filters') }}</p>
                </div>

                <div v-else class="collection-grid">
                    <!-- ■タップするとカードを拡大して見られる -->
                    <button
                        v-for="(card, index) in filteredCollection"
                        :key="card.instanceId"
                        class="collection-item"
                        :aria-label="$t(card.name + 'を拡大して見る', 'Zoom in on ' + card.name)"
                        @click="focusCard(index)"
                    >
                        <CollectionCard :card="card" />
                    </button>
                </div>
            </div>

            <!-- 削除：<footer class="collection-foot">  <button type="button" class="collection-reset" @click="askResetCollection">カードクリア（仮）</button> </footer> -->
        </div>
    </div>

    <!-- ■カードの拡大表示（一覧のカードをタップ） -->
    <div v-if="focusedCard" class="focus-modal" @click.self="closeFocus">
        <button class="focus-close" :aria-label="$t('閉じる', 'Close')" @click="closeFocus">✕</button>
        <button class="focus-nav focus-prev" :aria-label="$t('前のカード', 'Previous card')" :disabled="focusedIndex === 0" @click.stop="moveFocus(-1)">◀</button>

        <div :key="focusedCard.instanceId" class="focus-card" :style="{ '--s': focusScale }">
            <CollectionCard :card="focusedCard" />
        </div>

        <button class="focus-nav focus-next" :aria-label="$t('次のカード', 'Next card')" :disabled="focusedIndex === filteredCollection.length - 1" @click.stop="moveFocus(1)">▶</button>
        <p class="focus-count">{{ focusedIndex + 1 }} / {{ filteredCollection.length }}</p>
    </div>

    <!-- ■確認ダイアログ（ネイティブのconfirmは環境によって動かないため画面内で出す） -->
    <div v-if="confirmReset" class="confirm-modal">
        <div class="confirm-box">
            <p>{{ $t('獲得したカードをすべて消去してもよろしいですか？', 'Clear all collected cards?') }}</p>
            <div class="confirm-actions">
                <button class="confirm-no" @click="confirmReset = false">{{ $t('いいえ', 'No') }}</button>
                <button class="confirm-yes" @click="resetCollection">{{ $t('消去する', 'Clear') }}</button>
            </div>
        </div>
    </div>
  </div>
</template>

<script>
import {
    CAVE_AREAS,
    CAVE_AREA_IDS,
    loadCaveKeys,
    changeCaveKey,  // カギ保存で修正saveCaveKeys,
    loadLastCaveArea
} from "./caveAreas.js";
import { getSession } from "@/utils/session.js";
import { playUnlockSound, playChestOpenSound, playCardSound } from "@/utils/sounds.js";
import db from "@/firebase.js";
import { t } from "@/utils/lang.js";
import CollectionCard from "./CollectionCard.vue";
import {
    getCurrentUser,
    getCardLibrary,
    loadCardImage,
    fetchMyCardInstances,
    drawCard,
    addCardInstance,
    toDisplayCard
} from "@/utils/cards.js";

export default {
    components: { CollectionCard },

    data() {
        return {         
          // ■カードはFirestoreのカードライブラリ（cards）から出し、所持カード（cardInstances）として保存する
          library: [],
          user: null,
          areas: CAVE_AREAS,
          caveKeys: {}, // カギ更新変更：loadCaveKeys(),
          keysLoaded: false, // カギの読み込みが終わったか（読み込み中に「カギ0本」を出さないため）
          selectedArea: CAVE_AREA_IDS[0],
          chestPhase: "idle", // idle | unlocking | opening | open
          showOverlay: false,
          showBook: false,
          currentCard: {
              id: "",
              name: "",
              icon: "",
              owner: "",
              level: "",
              rare: "",
              area1: "",
              area2: "",
              card: ""
          },
          collection: [],
          collectionLoading: false,
          collectionNotice: "",
          // ■一覧でタップしたカードの拡大表示（collectionの添字。nullなら閉じている）
          focusedIndex: null,
          focusScale: 2,
          confirmReset: false,
          // フィルタ用データ
          filterStatus: "all", // "all": すべて, "unused": 未使用, "used": 使用中
          filterArea: "all",   // "all": 全地域, または エリアID ("lake", "forest", etc.),

          isOpening: false,
        };
    },

    computed: {
        // ■陣取りゲームから直接来たか（洞窟へ行くときに付く印）
        fromDomination() {
            return this.$route.query.from === "domination";
        },
        // 絞り込まれたカード一覧
        filteredCollection() {
            return this.collection.filter(card => {
                // ① 盤面使用状況のフィルタ
                const isUsed = Boolean(
                    card.isUsed === true || card.isUsed === "true" ||
                    card.used === true || card.used === "true" ||
                    card.inBoard === true || card.inBoard === "true"
                );
                if (this.filterStatus === "used" && !isUsed) return false;
                if (this.filterStatus === "unused" && isUsed) return false;
                // ② 地域（エリア）のフィルタ
                if (this.filterArea !== "all") {
                    const selectedAreaId = this.filterArea; // 例: "lake" など
                    const cardSource = String(card.obtainedFrom || "").toLowerCase();
                    if (!cardSource.includes(selectedAreaId.toLowerCase())) {
                        return false;
                    }
                }
                return true;
            });
        },

        focusedCard() {
            return this.focusedIndex === null ? null : this.filteredCollection[this.focusedIndex] || null;
        },

        selectedAreaInfo() {
            return CAVE_AREAS[this.selectedArea];
        },

        remainKeys() {
            return this.caveKeys[this.selectedArea] || 0;
        }
    },

    async mounted() {
        const cenId = getSession("loginCenId");
        if (!cenId) {
            console.error("CaveEndで会員IDを取得できません");
            alert(t("会員IDを取得できません。再ログインしてください。", "Could not get your member ID. Please log in again."));
            return;
        }
        // ■カードの情報は、カギの読み込みが失敗しても読み込む（先に始める）
        this.loadCardData();

        // ■データベースからカギ情報を読み込む
        try {
            this.caveKeys = await loadCaveKeys(cenId);
            this.keysLoaded = true;
        } catch (error) {
            console.error("カギ情報の読み込みに失敗しました:", error);
            alert(t("カギ情報を読み込めませんでした。", "Could not load your keys."));
            return;
        }

        // 最後に遊んだ洞窟のエリア → 無ければカギを持っているエリア → 無ければ先頭のエリア
        this.selectedArea =
            loadLastCaveArea() ||
            CAVE_AREA_IDS.find(id => this.caveKeys[id] > 0) ||
            CAVE_AREA_IDS[0];
    },

    methods: {
        // カードライブラリと会員情報は、別々に読む（片方が失敗しても、もう片方は使えるように）
        async loadCardData() {
            const [library, user] = await Promise.allSettled([
                getCardLibrary(),
                getCurrentUser()
            ]);
            if (library.status === "fulfilled") this.library = library.value;
            else console.error("カードライブラリの読み込みに失敗しました:", library.reason);
            if (user.status === "fulfilled") this.user = user.value;
            else console.error("会員情報の読み込みに失敗しました:", user.reason);
        },

        async openChest() {
            if (this.isOpening || this.chestPhase !== "idle") return;
            // まだ読めていなければ、いまもう一度読む（読めないときは、読めていないことを伝える）
            if (!this.library.length) this.library = await getCardLibrary().catch(() => []);
            if (!this.user) this.user = await getCurrentUser().catch(() => null);
            if (!this.library.length || !this.user) {
                alert(t("カードの情報を読めませんでした。通信状況を確かめて、もう一度ためしてください。", "Could not load the card data. Check your connection and try again."));
                return;
            }
            const cenId = getSession("loginCenId");
            const areaId = this.selectedArea;
            if (!cenId) { alert(t("会員IDを取得できません。再ログインしてください。", "Could not get your member ID. Please log in again."));
                return;
            }
            // ★追加：カギが0本なら宝箱を開かない
            const currentKeys = Number(this.caveKeys[areaId] || 0);
            if (currentKeys <= 0) {
                alert(t(`${this.areas[areaId].name}のカギがありません。`, `No ${this.areas[areaId].nameEn} keys left.`));
                return;
            }

            this.isOpening = true;
            this.currentCard = {
                cardId: "", instanceId: "", name: "", icon: "", owner: "", level: "",
                rare: "", area1: "", area2: "", card: ""
            };
            let keyConsumed = false;
            // 押したらすぐ宝箱を動かす（保存が終わるのを待つと、ボタンを押してから遅く見えるため）
            this.chestPhase = "unlocking";
            playUnlockSound();
            // 画面のカギ数も先に1本減らして見せる（保存できなかったときは、下で元に戻す）
            this.caveKeys = { ...this.caveKeys, [areaId]: currentKeys - 1 };
            try {
                // ① Firestoreでカギを1本消費
                const nextCount = await changeCaveKey( cenId, areaId, -1 );
                keyConsumed = true;
                // ② 画面のカギ数をデータベースと同期
                this.caveKeys = {
                    ...this.caveKeys,
                    [areaId]: nextCount
                };
                // ③ カードを抽選
                const card = drawCard(this.library, areaId);
                // 出たカードの写真は、宝箱が動いている間に読んでおく（開いたあとに写真が空にならないように）
                const picture = card.image ? null : loadCardImage(card.cardId).catch(() => {});
                // ④ カードをデータベースに保存
                const saving = addCardInstance({
                    card,
                    user: this.user,
                    obtainedFrom: `cave:${areaId}`
                });

                // 宝箱
                const wait = ms =>
                    new Promise(resolve => setTimeout(resolve, ms));
                await wait(300);
                this.chestPhase = "opening";
                playChestOpenSound();
                await wait(600);
                const instance = await saving;
                // 写真が遅いときは、3秒で先に進む（読めしだい、あとから出る）
                await Promise.race([picture, wait(3000)]);

                this.currentCard = toDisplayCard(card, instance);
                this.chestPhase = "open";
                this.showOverlay = true;
                playCardSound();
            } catch (error) {
                console.error("宝箱を開く処理に失敗しました:", error);
                // 消されたカードを抽選した場合に備え、次に開くときはカード一覧を読み直す
                this.library = [];
                // ⑤ カード保存などに失敗した場合は、消費したカギを返す
                if (keyConsumed) {
                    try {
                        const restoredCount = await changeCaveKey( cenId, areaId, 1 );
                        this.caveKeys = {
                                ...this.caveKeys, [areaId]: restoredCount };
                    } catch (restoreError) {
                        console.error(
                            "カギの返却に失敗しました:",
                            restoreError
                        );
                        // データベースから最新のカギ数を再取得
                        try {
                            this.caveKeys = await loadCaveKeys(cenId);
                        } catch (reloadError) {
                            console.error(
                                "カギ情報の再取得に失敗しました:",
                                reloadError
                            );
                        }
                    }
                } else {
                    // カギを消費できなかった場合も最新情報を確認
                    try {
                        this.caveKeys = await loadCaveKeys(cenId);
                    } catch (reloadError) {
                        console.error(
                            "カギ情報の再取得に失敗しました:",
                            reloadError
                        );
                    }
                }
                this.chestPhase = "idle";
                alert(
                    t("宝箱を開けられませんでした。\n", "Could not open the chest.\n") +
                    (error.message || t("通信状態を確認してください。", "Please check your connection."))
                );
            }
        },



//             if (this.remainKeys <= 0) {
//                 alert(`${this.selectedAreaInfo.name}のカギがありません`);
//                 return;
//             }
//             if (!this.library.length || !this.user) {
//                 alert("カード情報を読み込み中です。少し待ってからもう一度開けてください。");
//                 return;
//             }
// 
//             const areaId = this.selectedArea;
//             const card = drawCard(this.library, areaId);
// 
//             this.caveKeys[areaId]--;
//             saveCaveKeys(this.caveKeys);
// 
//             // カギを差して回す(〜1.1秒) → 錠前が外れてフタが開く(〜1.9秒) → カード登場
//             // 演出の間に、引いたカードを所持カードとしてDBに保存する
//             this.chestPhase = "unlocking";
//             const saving = addCardInstance({
//                 card,
//                 user: this.user,
//                 obtainedFrom: `cave:${areaId}`
//             });
//             const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
// 
//             await wait(1100);
//             this.chestPhase = "opening";
//             await wait(900);
// 
//             try {
//                 const instance = await saving;
//                 this.currentCard = toDisplayCard(card, instance);
//                 this.chestPhase = "open";
//                 this.showOverlay = true;
//             } catch (error) {
//                 console.error("カードの保存に失敗しました:", error);
//                 // 保存できなかったらカギを返す
//                 this.caveKeys[areaId]++;
//                 saveCaveKeys(this.caveKeys);
//                 this.chestPhase = "idle";
//                 alert("カードを保存できませんでした。通信状況を確認して、もう一度開けてください。");
//             }
//         },
// 
        // 宝箱から飛び出すキラキラの向き・距離・タイミング（上方向に扇状に散らす）
        sparkleStyle(n) {
            const angle = (-160 + (140 / 13) * (n - 1)) * Math.PI / 180;
            const distance = 130 + (n * 37) % 90;
            return {
                "--dx": `${Math.cos(angle) * distance}px`,
                "--dy": `${Math.sin(angle) * distance}px`,
                "--delay": `${(n * 53) % 250}ms`,
                "--size": `${6 + (n * 7) % 7}px`
            };
        },

        closeCard() {
            this.showOverlay = false;
            this.chestPhase = "idle";
            this.isOpening = false;
            this.currentCard = {
                cardId: "",
                instanceId: "",
                name: "",
                icon: "",
                owner: "",
                level: "",
                rare: "",
                area1: "",
                area2: "",
                card: ""
            };
        },

        // ■獲得カード一覧：自分の所持カード（cardInstances）をカードライブラリの情報と合わせて表示
        async showCollection() {
            this.showBook = true;
            this.collectionLoading = true;
            try {
                const user = this.user || await getCurrentUser();
                if (!this.library.length) this.library = await getCardLibrary();
                const instances = user ? await fetchMyCardInstances(user.uid) : [];
                const libraryById = Object.fromEntries(this.library.map(card => [card.cardId, card]));
                
                this.collection = instances
                    .filter(instance => libraryById[instance.cardId])
                    .sort((a, b) => (b.obtainedAt?.seconds || 0) - (a.obtainedAt?.seconds || 0))
                    // ■{ ...カード } でコピーすると、出さないカードの写真まで読むので、足すほうで書く
                    .map(instance => Object.assign(toDisplayCard(libraryById[instance.cardId], instance), {
                        instanceId: instance.instanceId,
                        obtainedFrom: instance.obtainedFrom || "", // ★ ここを追加して獲得元のエリア情報を保持させる
                        status: instance.status || "collection", 
                        isUsed: instance.status && instance.status !== "collection"
                    }));
            } catch (error) {
                console.error("獲得カードの読み込みに失敗しました:", error);
                this.collection = [];
            } finally {
                this.collectionLoading = false;
            }
        },

        closeCollection() {
            this.showBook = false;
            this.focusedIndex = null;
            this.confirmReset = false;
            this.collectionNotice = "";
        },

        // ■一覧のカードをタップ → 画面に収まる最大2倍まで拡大して表示
        focusCard(index) {
            const maxByHeight = (window.innerHeight * 0.78) / 220;
            const maxByWidth = (window.innerWidth * 0.86) / 150;
            this.focusScale = Math.max(1, Math.min(2.2, maxByHeight, maxByWidth));
            this.focusedIndex = index;
        },

        moveFocus(delta) {
            const next = this.focusedIndex + delta;
            if (next < 0 || next >= this.filteredCollection.length) return;
            this.focusedIndex = next;
        },

        closeFocus() {
            this.focusedIndex = null;
        },

        // ■テスト用：カード一括クリア（確認は画面内ダイアログで行う）
        askResetCollection() {
            if (this.collection.length === 0) {
                this.collectionNotice = t("クリアするカードがありません。", "There are no cards to clear.");
                return;
            }
            this.collectionNotice = "";
            this.confirmReset = true;
        },

        resetCollection() {
            this.confirmReset = false;
            // ■テスト用：自分の所持カードをDBから削除する
            const batch = db.batch();
            this.collection.forEach(card => {
                batch.delete(db.collection("cardInstances").doc(card.instanceId));
            });
            batch.commit()
                .then(() => {
                    this.collection = [];
                    this.focusedIndex = null;
                    this.collectionNotice = t("図鑑をリセットしました。", "The card book was reset.");
                })
                .catch(error => {
                    console.error("カードの削除に失敗しました:", error);
                    this.collectionNotice = t("カードを削除できませんでした。", "Could not delete the cards.");
                });
        },

        // ■陣取りゲームから洞窟へ直接来たときの「陣取りにもどる」（出口から入口へ戻る遠回りをしなくてよい）
        backToDomination() {
            this.$router.push("/dominationGame");
        },

        activateGate() {
            const warp = this.$refs.warp;
            warp.style.width = "300vmax";
            warp.style.height = "300vmax";
            setTimeout(() => {
                this.$router.push("/cave-adventure/cave-entrance");
            }, 600);
        },
        warpDungeon() {
            const warp = this.$refs.warp;
            warp.style.width = "300vmax";
            warp.style.height = "300vmax";
            setTimeout(() => {
                this.$router.push({
                    path: "/cave-adventure/cave-game", query: this.fromDomination ? { area: this.selectedArea, from: "domination" } : { area: this.selectedArea }
                });           
            }, 600);
       
        }
    }
};
</script>

<style scoped>
    *{box-sizing:border-box}
    .wrap-whole-page{
        margin:0;font-family:sans-serif;height:100vh !important;
        display:flex;justify-content:center;align-items:center;flex-direction:column;
        justify-content:safe center; /* 画面に入りきらないときは、上が切れないように上からならべる */
        background:radial-gradient(circle,#5b4732,#1d1711) !important;
        /* ■スマートフォン揺れを抑える（縦は、入りきらないときだけスクロール） */
        overflow-x: hidden;
        overflow-y: auto;
    }
    /* ■高さが足りない画面でも、中身はつぶさない（宝箱がつぶれると、錠前が下のボタンに重なる） */
    .wrap-whole-page > *{flex-shrink:0}
    #result{
        color:#fff;
        font-weight:900;
        font-size:36px;
        letter-spacing:2px;
        text-shadow:
            3px 3px 0 #000,
            0 0 10px #000,
            0 0 20px gold;
        margin-bottom:20px;
    }

    .chest{
        position:relative;width:340px;height:240px;cursor:pointer;
        margin-top:70px; /* 開いたフタが上の「のこりのカギ」表示に重ならないように */
        /* 少し上から見下ろす視点にして、フタが奥に倒れる様子を見せる */
        perspective:700px;
        perspective-origin:50% -200px;
    }
    /* ■高さが低い画面（ノートPCなど）では、形を保ったまま宝箱を小さくする */
    @media (max-height: 760px){
        .chest{zoom:.75}
    }
    /* ■常にうっすら揺れて「押せる」ことが伝わるようにする（タッチ端末はhoverが効かないため） */
    .chest.phase-idle{animation:chest-bob 1.6s ease-in-out infinite}

    /* 宝箱を開くボタン（文字だけに見えないよう、枠と背景をつける） */
    /* 陣取りゲームにもどるボタン */
    .back-domination{
        margin-top:16px;padding:14px 28px;border-radius:999px;width:min(88vw,340px);
        background:linear-gradient(180deg,#ffe27a,#f5b82e);border:3px solid #fff3c4;color:#4a3000;
        font-size:19px;font-weight:900;cursor:pointer;
        box-shadow:0 4px 14px rgba(0,0,0,.45);
    }
    .back-domination:disabled{opacity:.4;cursor:default}
    .tap-hint{
        display:inline-flex;align-items:center;justify-content:center;
        margin:16px 0 0;padding:12px 28px;border-radius:999px;cursor:pointer;
        color:#fff;font-weight:900;font-size:18px;
        background:rgba(0,0,0,.55);border:3px solid #ffd84d;
        box-shadow:0 0 14px rgba(255,216,77,.6);
        text-shadow:2px 2px 0 #000,0 0 10px #000;
        animation:tap-hint-pulse 1.4s ease-in-out infinite;
        user-select:none;-webkit-user-select:none;
    }
    /* カギが0本のときは、宝箱を暗い灰色にして「開けられない」と分かるようにする */
    .chest.no-key{filter:grayscale(1) brightness(.5)}
    .no-key-banner{
        margin-top:16px;padding:12px 24px;border-radius:16px;text-align:center;
        background:rgba(0,0,0,.7);border:3px solid #ff6b6b;
        color:#fff;text-shadow:2px 2px 0 #000,0 0 10px #000;
    }
    .no-key-title{font-size:22px;font-weight:900;margin:0}
    .no-key-sub{font-size:15px;font-weight:700;margin:6px 0 0}
    @keyframes tap-hint-pulse{
        0%,100%{opacity:.65;transform:scale(1)}
        50%{opacity:1;transform:scale(1.06)}
    }
    .chest.phase-unlocking{animation:chest-shake .35s ease-in-out .75s}

    .base{
        position:absolute;bottom:0;width:100%;height:140px;z-index:2;
        border:6px solid #d4af37;
        background:repeating-linear-gradient(90deg,#5a341c 0,#734624 20px,#5a341c 40px);
    }
    /* フタが開いたときに見える箱の中 */
    .inside{
        position:absolute;top:0;left:0;right:0;height:34px;
        background:linear-gradient(#1a0e06,#3a2415);
        box-shadow:inset 0 -10px 30px rgba(255,210,80,.9);
        opacity:0;transition:opacity .3s;
    }
    .phase-opening .inside,.phase-open .inside{opacity:1}

    .lid{
        position:absolute;top:0;width:100%;height:110px;z-index:3;
        transform-origin:50% 100%;
        transform-style:preserve-3d;
        transition:transform .45s ease-in;
    }
    .lid-face{
        position:absolute;inset:0;
        border:6px solid #d4af37;border-radius:170px 170px 0 0;
        backface-visibility:hidden;
    }
    .lid-front{
        background:repeating-linear-gradient(90deg,#5a341c 0,#734624 20px,#5a341c 40px);
    }
    /* フタの裏側（開いたときに見える面） */
    .lid-back{
        transform:rotateX(180deg);
        background:linear-gradient(#2b180c,#4a2c16);
    }
    /* フタ：一度ガタッと浮いてから、奥へ倒れながらはね上がる */
    .phase-opening .lid{animation:lid-open .8s cubic-bezier(.3,1.3,.5,1) forwards}
    .phase-open .lid{transform:translate(-25px,-80px) rotate(-12deg) rotateX(35deg)}

    .lock{
        position:absolute;left:50%;top:118px;transform:translateX(-50%);
        width:55px;height:70px;border-radius:10px;z-index:4;
        background:gold;
        transition:transform .5s ease-in,opacity .5s ease-in;
    }
    .lock:before{
        content:"";position:absolute;left:50%;top:16px;transform:translateX(-50%);
        width:16px;height:16px;background:#3a2415;border-radius:50%;
    }
    .lock:after{
        content:"";position:absolute;left:50%;top:30px;transform:translateX(-50%);
        width:8px;height:22px;background:#3a2415;border-radius:0 0 4px 4px;
    }
    .phase-opening .lock,.phase-open .lock{
        transform:translateX(-50%) translateY(90px) rotate(28deg);
        opacity:0;
    }

    /* カギ：上から差し込んで回す */
    .key{
        position:absolute;left:50%;top:92px;width:24px;height:64px;z-index:5;
        margin-left:-12px;
        opacity:0;pointer-events:none;
        filter:drop-shadow(0 0 6px rgba(255,216,77,.8));
    }
    .phase-unlocking .key{animation:key-insert 1.1s ease-out forwards}
    .phase-opening .key,.phase-open .key{
        opacity:0;transform:translateY(90px) rotateY(90deg);
        transition:transform .5s ease-in,opacity .5s ease-in;
    }

    /* 箱の中からあふれる光 */
    .chest-glow{
        position:absolute;left:50%;top:100px;width:420px;height:420px;z-index:1;
        transform:translate(-50%,-50%) scale(0);
        border-radius:50%;
        background:radial-gradient(circle,rgba(255,236,150,.95) 0%,rgba(255,200,60,.55) 30%,transparent 65%);
        pointer-events:none;
        transition:transform .6s ease-out;
    }
    .phase-opening .chest-glow,.phase-open .chest-glow{transform:translate(-50%,-50%) scale(1)}

    .light-rays{
        position:absolute;left:50%;top:100px;width:620px;height:620px;z-index:0;
        margin:-310px 0 0 -310px;
        border-radius:50%;
        background:repeating-conic-gradient(rgba(255,225,120,.45) 0 8deg,transparent 8deg 22deg);
        -webkit-mask-image:radial-gradient(circle,#000 20%,transparent 68%);
        mask-image:radial-gradient(circle,#000 20%,transparent 68%);
        opacity:0;transform:scale(.3);
        pointer-events:none;
        transition:opacity .5s ease-out,transform .7s ease-out;
    }
    .phase-opening .light-rays,.phase-open .light-rays{
        opacity:1;transform:scale(1);
        animation:rays-spin 12s linear infinite;
    }

    .sparkle{
        position:absolute;left:50%;top:100px;z-index:6;
        width:var(--size);height:var(--size);
        margin:calc(var(--size) / -2) 0 0 calc(var(--size) / -2);
        border-radius:50%;
        background:#fff6c4;
        box-shadow:0 0 8px 2px #ffd84d;
        opacity:0;pointer-events:none;
    }
    .phase-opening .sparkle{animation:sparkle-burst .9s ease-out var(--delay) forwards}

    @keyframes chest-bob{
        0%,100%{transform:translateY(0)}
        50%{transform:translateY(-4px)}
    }
    @keyframes chest-shake{
        0%,100%{transform:rotate(0)}
        25%{transform:rotate(-2.5deg)}
        50%{transform:rotate(2.5deg)}
        75%{transform:rotate(-1.5deg)}
    }
    @keyframes key-insert{
        0%{opacity:0;transform:translateY(-120px)}
        40%{opacity:1;transform:translateY(-8px)}
        50%{opacity:1;transform:translateY(0)}
        85%,100%{opacity:1;transform:translateY(0) rotateY(90deg)}
    }
    @keyframes lid-open{
        0%{transform:none}
        20%{transform:translateY(-14px)}
        30%{transform:translateY(-6px)}
        100%{transform:translate(-25px,-80px) rotate(-12deg) rotateX(35deg)}
    }
    @keyframes rays-spin{
        from{transform:scale(1) rotate(0)}
        to{transform:scale(1) rotate(360deg)}
    }
    @keyframes sparkle-burst{
        0%{opacity:0;transform:translate(0,0) scale(.4)}
        15%{opacity:1}
        100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1)}
    }

    /* カード登場：箱の方向から回転しながら飛び出す */
    .overlay{animation:overlay-in .3s ease-out;perspective:1200px}

    /* 画像がまだ無いカード */
    .no-image{
        display:flex;flex-direction:column;align-items:center;justify-content:center;
        width:100%;height:100%;min-height:120px;
        font-size:48px;color:#8a7a5c;background:#f3eee2;border-radius:8px;
    }
    .no-image span{font-size:12px;font-weight:bold;margin-top:4px}
    .no-image.small{min-height:60px;font-size:28px}
    .overlay .card{animation:card-reveal .85s cubic-bezier(.2,1.25,.4,1)}
    @keyframes overlay-in{
        from{background:rgba(0,0,0,0)}
        to{background:rgba(0,0,0,.75)}
    }
    @keyframes card-reveal{
        0%{opacity:0;transform:translateY(180px) scale(.2) rotateY(540deg)}
        50%{opacity:1}
        100%{opacity:1;transform:translateY(0) scale(1) rotateY(0)}
    }

    @media (prefers-reduced-motion: reduce){
        .chest,.lid,.key,.sparkle,.light-rays,.overlay,.overlay .card,.tap-hint{animation:none !important}
    }
    button{margin:8px;padding:10px 16px}
    .chest, .area-tab, button { touch-action: manipulation; }

    .area-tabs{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
    .area-tab{
        margin:0;padding:6px 14px;border-radius:999px;
        display:inline-flex;align-items:center;gap:6px;
        background:rgba(0,0,0,.35);color:#fff;font-weight:bold;font-size:14px;
        border:2px solid var(--area-color);
        opacity:.65;transition:opacity .2s,background .2s;
    }
    .area-tab.active{background:var(--area-color);opacity:1}
    .area-tab.active .area-key{background:rgba(0,0,0,.3)}
    .area-tab:disabled{cursor:default}
    /* カギが0本のエリアは、灰色の点線にして「今は使えない」と分かるようにする */
    .area-tab.empty{opacity:.45;border-style:dashed;filter:grayscale(1)}
    .area-key{
        display:inline-flex;align-items:center;justify-content:center;
        width:22px;height:22px;border-radius:50%;
        background:var(--area-color);border:2px solid #fff;font-size:11px;
    }

    /* 全画面オーバーレイ */
    .overlay{
        position:fixed !important;
        inset:0 !important;
        background:rgba(0,0,0,.75);
        display:flex;
        justify-content:center;
        align-items:center;
        z-index:9999;
    }

    /* カード本体 */
    .card{
        width: 300px;
        height: 440px;
        background-size: 100% 100%;
        background-repeat: no-repeat;
        padding: 20px;
        text-align: center;
        position: relative !important;
        margin: 0 !important;
    }

    /* 上部ヘッダー部 */
    .card-top {
        position: relative;
        height: 60px;
        pointer-events: none; /* 下の要素の操作を妨げない */
    }
    .eco-level {
        position: absolute !important;
        top: 40px !important;       /* カード上端からの位置 */
        left: 30px !important;      /* カード左端からの位置 */
        width: 100px !important;     /* ブロック幅を固定 */
        display: flex !important;
        flex-direction: column !important; /* 画像と文字を縦に綺麗に並べる */
        align-items: center !important;    /* 左右中央揃え */
        margin: 0 !important;
        padding: 0 !important;
        z-index: 100 !important;
        pointer-events: none !important;
    }
    .team-color-bg {
        position: absolute !important;
        top: 30 !important;
        left: 10 !important;
        width: 100px !important;      /* マークより少し大きめにするか同サイズに調整 */
        height: 100px !important;
        object-fit: contain !important;
        z-index: 1 !important;        /* 最背面に配置 */
        transform: scale(1.5) !important;
        transform-origin: center center !important;
    }
    .eco-level img {
        position: absolute !important; /* 親要素のFlex配置に従わせる */
        top: -10px !important;
        width: 60px !important;      /* アイコンの幅 */
        height: 60px !important;     /* アイコンの高さ */
        object-fit: contain !important;
        margin: 0 !important;
        padding: 0 !important;
        z-index: 2 !important;
    }
    .eco-level span {
        position: absolute !important; /* 親要素のFlex配置に従わせる */
        transform: none !important;
        top: 65px !important;
        padding: 0 !important;
        display: block !important;
        text-align: center !important;
        font-size: 13 px !important;
        line-height: 1.2 !important;
        white-space: nowrap !important;
        color: #000000 !important;
        font-weight: bold !important;
    }
    .card-top-right {
        position: absolute !important;
        top: 10px !important;
        right: 15px !important;
        display: flex !important;
        flex-direction: column !important; /* レア度とすみかを縦並び */
        align-items: flex-end !important;   /* 右揃え */
        z-index: 100 !important;
        pointer-events: none !important;
    }
    .rarity {
        display: flex !important;
        align-items: baseline !important; /* 下端揃えで綺麗に並べる */
        gap: 12px !important;
    }
    .rarity span{
        font-size: 13px !important;
        color: #000 !important;
        font-weight: bold !important;
    }
    .rarity strong {
        font-size: 38px !important;
        font-family: serif !important;
        color: #000 !important;
        line-height: 1 !important;
    }
    .habitat {
        display: flex !important;
        align-items: center !important;
        gap: 4px !important;
        margin-top: 10px !important;
    }
    .habitat span {
        font-size: 13px !important;
        color: #000 !important;
        font-weight: bold !important;
    }
    .habitat img {
        width: 48px !important;            /* すみかアイコンのサイズ */
        height: 48px !important;
        object-fit: contain !important;
    }
    /* 生きもの画像エリア（大きさを適正化しボタン被りを防止） */
    .card-image {
        position: absolute;
        top: 85px;
        left: 50%;
        transform: translateX(-50%);
        width: 250px;
        height: 280px;
        display: flex;
        align-items: center;
        justify-content: center;
        pointer-events: none; /* クリック判定を透過させてボタンを押せるように */
    }
    .card-image img {
        width: 100%;
        height: 100%;
        object-fit: contain;
    }

    /* 生きものの名前 */
    .card-name {
        position: absolute;
        top: 320px;
        left: 50%;
        transform: translateX(-50%);
        width: 100%;
        margin: 0;
        font-size: 22px;
        font-weight: bold;
        text-align: center;
        pointer-events: none;
    }

    /* 発見者 */
    .discoverer {
        position: absolute;
        top: 350px;
        left: 50%;
        transform: translateX(-50%);
        width: 100%;
        margin: 0;
        font-size: 13px;
        text-align: center;
        pointer-events: none;
    }

    /* 閉じるボタン（最下部に配置し確実にクリック可能化） */
    .close-btn {
        position: absolute !important;
        bottom: 20px !important; /* ★この数値を小さく(10px等)するとさらに下に下がります */
        left: 50% !important;
        transform: translateX(-50%) !important;
        z-index: 10000 !important;
        pointer-events: auto !important;
        margin: 0 !important;
        padding: 6px 24px !important;
        background-color: #ffffff !important;
        border: 2px solid #444444 !important;
        border-radius: 6px !important;
        font-size: 13px !important;
        font-weight: bold !important;
        color: #333 !important;
        cursor: pointer !important;
    }
    .close-btn:hover {
        background-color: #eee !important;
    }

    /* ■獲得カード一覧（シート型） */
    .collection-modal{
        position:fixed;inset:0;z-index:9999;
        background:rgba(8,6,4,.72);
        -webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);
        display:flex;align-items:flex-end;justify-content:center;
        animation:overlay-in .25s ease-out;
    }
    .collection-sheet{
        width:min(100%,760px);max-height:88vh;
        display:flex;flex-direction:column;
        background:linear-gradient(180deg,#2a2219,#17120d);
        border:1px solid rgba(212,175,55,.35);border-bottom:none;
        border-radius:22px 22px 0 0;
        box-shadow:0 -12px 40px rgba(0,0,0,.5);
        color:#f6ecd6;
        animation:sheet-up .3s cubic-bezier(.2,.9,.3,1);
    }
    @keyframes sheet-up{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
    @media (min-width:768px){
        .collection-modal{align-items:center}
        .collection-sheet{border-bottom:1px solid rgba(212,175,55,.35);border-radius:22px}
    }
    .collection-head{
        display:flex;align-items:center;justify-content:space-between;
        padding:18px 20px 10px;
    }
    .collection-head h2{margin:0;font-size:20px;font-weight:900;letter-spacing:1px;color:#ffe9a8}
    .collection-head p{margin:2px 0 0;font-size:12px;color:#bfae8a}
    .collection-close{
        margin:0;padding:0;width:36px;height:36px;border-radius:50%;
        background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);
        color:#f6ecd6;font-size:15px;cursor:pointer;transition:background .2s;
    }
    .collection-close:hover{background:rgba(255,255,255,.18)}
    .collection-notice{
        margin:0 20px 6px;padding:8px 12px;border-radius:10px;font-size:12px;
        background:rgba(212,175,55,.15);color:#ffe9a8;
    }
    .collection-body{flex:1;overflow-y:auto;padding:8px 16px 16px;-webkit-overflow-scrolling:touch}
    .collection-grid{
        display:grid;grid-template-columns:repeat(auto-fill,150px);
        justify-content:center;gap:18px 16px;padding:6px 0;
    }
    .collection-item{
        margin:0;padding:0;border:none;background:none;cursor:pointer;
        border-radius:10px;line-height:0;
        filter:drop-shadow(0 6px 10px rgba(0,0,0,.45));
        transition:transform .18s ease,filter .18s ease;
        -webkit-tap-highlight-color:transparent;
    }
    .collection-item:hover{transform:translateY(-4px) scale(1.03);filter:drop-shadow(0 12px 16px rgba(0,0,0,.55))}
    .collection-item:active{transform:scale(.97)}
    .collection-item:focus-visible{outline:3px solid #ffd84d;outline-offset:3px}

    .skeleton-card{
        width:150px;height:220px;border-radius:10px;
        background:linear-gradient(100deg,#3a3126 30%,#4a3f31 50%,#3a3126 70%);
        background-size:200% 100%;animation:skeleton 1.2s linear infinite;
    }
    @keyframes skeleton{from{background-position:200% 0}to{background-position:-200% 0}}

    .collection-empty{text-align:center;padding:48px 16px 40px;color:#d8c9a6}
    .collection-empty .empty-icon{font-size:56px;margin-bottom:10px}
    .collection-empty p{margin:4px 0;font-weight:bold}
    .collection-empty .sub{font-size:12px;font-weight:normal;color:#a89877}

    .collection-foot{
        padding:10px 20px calc(14px + env(safe-area-inset-bottom));
        border-top:1px solid rgba(255,255,255,.08);text-align:right;
    }
    .collection-reset{
        margin:0;padding:6px 12px;background:none;border:1px solid rgba(255,120,120,.5);
        border-radius:8px;color:#ff9c9c;font-size:11px;cursor:pointer;
    }
    .collection-reset:hover{background:rgba(255,80,80,.15)}

    /* ■カードの拡大表示 */
    .focus-modal{
        position:fixed;inset:0;z-index:10001;
        background:rgba(6,4,2,.88);
        -webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);
        display:flex;align-items:center;justify-content:center;
        animation:overlay-in .2s ease-out;
    }
    .focus-card{
        line-height:0;
        transform:scale(var(--s,2));
        filter:drop-shadow(0 18px 30px rgba(0,0,0,.6));
        animation:focus-pop .28s cubic-bezier(.2,1.2,.4,1);
    }
    @keyframes focus-pop{from{transform:scale(calc(var(--s,2) * .6));opacity:0}to{transform:scale(var(--s,2));opacity:1}}
    .focus-close,.focus-nav{
        position:absolute;margin:0;padding:0;border-radius:50%;
        background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);
        color:#fff;cursor:pointer;transition:background .2s,opacity .2s;
    }
    .focus-close:hover,.focus-nav:hover:not(:disabled){background:rgba(255,255,255,.25)}
    .focus-close{top:max(16px,env(safe-area-inset-top));right:16px;width:40px;height:40px;font-size:16px}
    .focus-nav{top:50%;transform:translateY(-50%);width:44px;height:44px;font-size:16px}
    .focus-nav:disabled{opacity:.25;cursor:default}
    .focus-prev{left:10px}
    .focus-next{right:10px}
    .focus-count{
        position:absolute;bottom:calc(18px + env(safe-area-inset-bottom));left:0;right:0;
        margin:0;text-align:center;color:#d8c9a6;font-size:13px;font-weight:bold;letter-spacing:2px;
    }

    /* ■確認ダイアログ */
    .confirm-modal{
        position:fixed;inset:0;z-index:10002;background:rgba(0,0,0,.6);
        display:flex;align-items:center;justify-content:center;padding:16px;
    }
    .confirm-box{
        width:min(100%,320px);background:#fff;color:#2b2b2b;border-radius:16px;
        padding:22px 20px;text-align:center;box-shadow:0 14px 40px rgba(0,0,0,.4);
    }
    .confirm-box p{margin:0 0 18px;font-weight:bold;line-height:1.5}
    .confirm-actions{display:flex;gap:10px;justify-content:center}
    .confirm-actions button{margin:0;padding:9px 18px;border-radius:10px;font-weight:bold;cursor:pointer;border:none}
    .confirm-yes{background:#e53935;color:#fff}
    .confirm-yes:hover{background:#c62828}
    .confirm-no{background:#e5e7eb;color:#333}
    .confirm-no:hover{background:#d1d5db}

    @media (prefers-reduced-motion: reduce){
        .collection-modal,.collection-sheet,.focus-modal,.focus-card,.skeleton-card{animation:none !important}
    }

    /* 帰還ゲート & ワープ */
    #returnGate {
        width: 100px;
        height: 100px;
        border-radius: 50%; border: 4px solid #00ff00; color: #00ff00;
        background: rgba(0, 255, 0, 0.1);
        display: flex; flex-direction: column; align-items: center;
        justify-content: center;
        text-align: center;
        line-height: 1.2;
        cursor: pointer;
        box-shadow: 0 0 20px #00ff00, inset 0 0 20px #00ff00;
        animation: pulse 2s infinite;
        z-index: 1000;
        margin-bottom: 30px;
    }
    #forestWarpGate {
        width: 100px;
        height: 100px;
        border-radius: 50%;
        border: 4px solid #ff00ff;
        color: #ff00ff;
        background: rgba(255,0,255,0.1);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        line-height: 1.2;
        font-size: 13px;
        cursor: pointer;
        box-shadow: 0 0 20px #ff00ff, inset 0 0 20px #ff00ff;
        animation: pulse 2s infinite;
        z-index: 1000;
    }
    @keyframes pulse {
        0%   { transform: scale(1); }
        50%  { transform: scale(1.1); }
        100% { transform: scale(1); }
    }

    /* ■スマホ幅：ゲートボタン・見出し・エリアタブが邪魔にならないよう小さくする */
    @media (max-width: 767px){
        /* ゲートを横に並べて、下のダンジョン・カギの表示と重ならないようにする */
        .top-info{ top:6px !important; left:6px !important; display:flex; gap:8px; }

        /* ゲートの丸に、名前（テキスト）も出す。見えないと何のボタンか分からないため */
        #returnGate,
        #forestWarpGate{
            width:76px !important;
            height:76px !important;
            border-width:2px !important;
            margin-bottom:0 !important;
            font-size:10px !important;
            line-height:1.15 !important;
            padding:4px !important;
        }
        #returnGate > div,
        #forestWarpGate > div{
            font-size:10px;
            margin-top:2px;
        }

        #result{ font-size:18px !important; letter-spacing:1px; margin-bottom:8px; }

        .area-tab{ padding:4px 10px; font-size:12px; }
        .area-key{ width:18px; height:18px; font-size:9px; }
    }

    #warpEffect {
        position: fixed; left: 50%; top: 50%; width: 0; height: 0;
        border-radius: 50%; background: black;
        transform: translate(-50%, -50%);
        z-index: 9999;
        pointer-events: none;
        transition: width 1.5s ease, height 1.5s ease;
    }

    /* フィルタコントロール */
    .collection-filters {
        display: flex;
        gap: 12px;
        padding: 10px 16px;
        background: rgba(0, 0, 0, 0.05);
        border-bottom: 1px solid #ddd;
        flex-wrap: wrap;
    }
    .filter-group {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 14px;
        font-weight: bold;
        color: #333;
    }
    .filter-group select {
        padding: 4px 8px;
        border-radius: 6px;
        border: 1px solid #ccc;
        background-color: #fff;
        font-size: 14px;
    }
    @media (max-width: 767px){
        .collection-filters {
            justify-content: center !important; }
        .filter-group {
            flex-direction: column !important;
            align-items: center !important; /* align-items: flex-start から center に変更すると中央に揃います */
            gap: 4px !important;
        }

        .collection-modal {
            align-items: flex-start !important;
            padding-top: max(10px, env(safe-area-inset-top)) !important;
        }
        .collection-sheet {
            border-radius: 0 0 18px 18px !important;
            max-height: 90vh !important;
        }
    }
/* 使用中バッジの指定（任意） */
    .collection-item {
        position: relative;
    }
    .used-badge {
        position: absolute;
        top: 6px;
        right: 6px;
        background: #e53e3e;
        color: white;
        font-size: 10px;
        font-weight: bold;
        padding: 2px 6px;
        border-radius: 4px;
        z-index: 5;
        box-shadow: 0 1px 3px rgba(0,0,0,0.3);
    }
</style>