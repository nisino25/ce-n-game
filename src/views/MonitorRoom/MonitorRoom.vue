<template>
    <div
    ref="room"
    class="monitor-room relative w-screen h-screen bg-slate-950 padding-4"
    :class="['frame-' + frameStyle, 'door-' + doorStyle, 'title-' + titleStyle]"
    :style="[themeVars, { overflowX: 'hidden', overflowY: scrollLocked ? 'hidden' : 'auto' }]"
    >
    <!-- ■div class="relative w-screen h-screen overflow-hidden bg-slate-950 padding-4" :style="themeVars" -->

        <!-- Background -->
        <div class="absolute inset-0 room-bg"></div>
            <!-- ■■帰還・ログアウトボタン -->
            <button
                class="return-button"
                @click="showExitConfirm = true"
            >
                 {{ $t('退出ボタン', 'Exit') }}
            </button>

        <!-- Title -->
        <h1 class="m-4 room-title font-bold tracking-wider">
            <span class="title-text">SECRET BASE<br>CONTROL ROOM</span>
            <!-- ■手元の開発環境のときだけDEMOと出して、本番と見分けられるようにする -->
            <span v-if="isLocalEnv" class="demo-badge">(DEMO)</span>
        </h1>

        <!-- ■復活Floor（床は画面より大きい（幅1100px・下にはみ出す）ので、はみ出した分でスクロールしないよう、枠で切る） -->
        <div class="absolute inset-0 overflow-hidden pointer-events-none">
            <div
                id="roomFloor"
                class="room-floor-3d"
                :class="floorClass"
                :style="{ height: floorH + 'px' }"
            ></div>
        </div>

        <!-- Top Monitors -->
        <div class="top-monitors-row flex justify-evenly items-center flex-wrap gap-2">
            <!-- Planet -->
            <div class="monitor monitor-globe">
                <span class="hud" aria-hidden="true"></span>
                <div class="flex flex-col items-center">
                    <div class="globe-bounce text-6xl mt-2 mb-3">🌍</div>

                    <!-- ■平塚エリアの「かんりょうりつ」：チームごとに、平塚のゲーム（全部で{{ hiratsukaSlotTotal }}か所ぶん）のうち、勝ったゲームの割合（実際の結果） -->
                    <div class="text-xs">
                        🌱{{ areaProgress.earth }}% 💧{{ areaProgress.water }}% 🌬{{ areaProgress.air }}%
                    </div>
                    <div class="mt-0.5 text-[10px] opacity-70">{{ $t('平塚の かんりょうりつ', 'Hiratsuka completion') }}</div>
                </div>
            </div>

            <!-- Cave -->
            <button
                class="monitor monitor-cave"
                @click="changeMode('cave-adventure/cave-entrance')"
            >
                <span class="hud" aria-hidden="true"></span>
                {{ $t('洞窟探検', 'Cave Exploration') }}
            </button>

            <!-- Repair -->
            <!-- <button
                class="monitor offline"
                @click="goRepair"
                >
                生きもの修復
            </button> -->
            <button
                class="monitor monitor-wild"
                :class="{ offline: cardCountsLoaded && personalCards < minCardsForWild }"
                @click="goWild"
            >
                <span class="hud" aria-hidden="true"></span>
                {{ wildChecking ? $t("確認中…", "Checking…") : $t("すみかにもどそう！", "Back to our hideout!") }}
            </button>


            <!-- Team -->
            <button
                class="monitor monitor-team"
                @click="goTeamRoom"
            >
                <span class="hud" aria-hidden="true"></span>
                <template v-if="myTeam">

                    <div class="text-center">

                        <div class="font-bold">
                            {{ $t(currentPlayerName + 'さん、', 'Hi, ' + currentPlayerName + '!') }}<br>
                            {{ $t('ようこそ、' + teamName + 'へ', 'Welcome to ' + teamName) }}
                        </div>

                        <div class="text-sm mt-2">
                            {{ $t('チーム人数：', 'Team members: ') }}{{ teamMembers.length }}{{ $t('名', '') }}
                        </div>

                        <div class="text-sm">
                            {{ $t('保有カード：', 'Cards: ') }}{{ personalCards }}{{ $t('枚', '') }}
                        </div>

                        <!-- ■自分のテラ（通貨）。アイコンは仮（ベッカさん作成中）で、差し替えは public/images/coin.png -->
                        <div class="text-sm font-bold flex items-center justify-center gap-1">
                            {{ terra === null ? "-" : terra }}{{ $t('テラ', ' Terra') }}
                            <img src="/images/coin.png" :alt="$t('テラ', 'Terra')" class="h-5 w-5 object-contain">
                        </div>

                    </div>

                </template>

                <template v-else>
                    🔒 LOCK
                </template>

            </button>

        </div>

        <!-- ■仮リンク集約：本来はそれぞれの本来の画面（地図側など）に組み込む予定の暫定導線をまとめておく場所
             ■スマホ幅で画面を覆ってしまわないよう、<details>で普段は折りたたんでおく
             ■閉じているときは右下に小さく出し、開いたときだけページの真ん中にモーダルとして出る -->
        <!-- ■body直下に出す（ページを中でスクロールしていても、画面の真ん中に来るように） -->
        <Teleport to="body">
        <details
            ref="devLinks"
            v-if="isAdmin"
            @toggle="devLinksOpen = $event.target.open"
            :class="devLinksOpen
                ? 'fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2'
                : 'fixed bottom-4 right-4'"
            class="z-[450] w-[17rem] max-w-[85vw] max-h-[75vh] overflow-y-auto bg-black/80 border border-dashed border-yellow-400/60 rounded-xl p-3 backdrop-blur-sm"
        >
            <summary class="text-yellow-300 text-xs font-bold tracking-wider cursor-pointer select-none">🔧 管理者用ページ</summary>

            <div class="mt-3 flex flex-col gap-5">
                <!-- ■機能ごとに並べる -->
                <section v-for="group in devLinkGroups" :key="group.title" class="flex flex-col gap-2">
                    <p class="text-[11px] font-bold text-yellow-300 text-left">{{ group.title }}</p>
                    <button
                        v-for="link in group.links"
                        :key="link.name"
                        class="text-xs text-left px-3 py-2 rounded-lg bg-yellow-400/10 hover:bg-yellow-400/20 text-yellow-100 border border-yellow-400/30 transition"
                        @click="$router.push({ name: link.name })"
                    >
                        {{ link.label }}
                    </button>
                </section>

                <section class="flex flex-col gap-2">
                    <p class="text-[11px] font-bold text-yellow-300 text-left">▶ デモ</p>
                    <button
                        class="text-xs text-left px-3 py-2 rounded-lg bg-yellow-400/10 hover:bg-yellow-400/20 text-yellow-100 border border-yellow-400/30 transition"
                        @click="openDemoLv4Game"
                    >
                        レベル4が出た試合を見る
                    </button>
                    <p v-if="demoMessage" class="text-[11px] text-yellow-200">{{ demoMessage }}</p>
                </section>

                <section class="flex flex-col gap-2">
                    <p class="text-[11px] font-bold text-yellow-300 text-left">🧹 そうさ</p>
                    <button
                        class="text-xs text-left px-3 py-2 rounded-lg bg-yellow-400/10 hover:bg-yellow-400/20 text-yellow-100 border border-yellow-400/30 transition disabled:opacity-50"
                        :disabled="tutorialResetting"
                        @click="resetTutorialFlags"
                    >
                        チュートリアル初回フラグを消す
                    </button>
                    <p v-if="tutorialResetMessage" class="text-[11px] text-yellow-200">{{ tutorialResetMessage }}</p>
                    <button
                        class="text-xs text-left px-3 py-2 rounded-lg bg-yellow-400/10 hover:bg-yellow-400/20 text-yellow-100 border border-yellow-400/30 transition disabled:opacity-50"
                        :disabled="introResetting"
                        @click="resetIntroFlag"
                    >
                        イントロ初回フラグを消す
                    </button>
                    <p v-if="introResetMessage" class="text-[11px] text-yellow-200">{{ introResetMessage }}</p>
                </section>
            </div>
        </details>
        </Teleport>

        <!-- ■管理者だけ：枠と扉のデザインを、その場で切りかえて見くらべる（この端末にだけ覚える） -->
        <Teleport to="body">
            <template v-if="isAdmin">
                <button
                    v-if="!designOpen"
                    type="button"
                    class="fixed bottom-4 left-4 z-[450] rounded-xl border border-dashed border-yellow-400/60 bg-black/80 px-3 py-2 text-xs font-bold text-yellow-300"
                    @click="designOpen = true"
                >🎨 デザイン</button>
                <div
                    v-else
                    class="fixed bottom-2 left-1/2 z-[450] w-[94vw] max-w-md -translate-x-1/2 rounded-xl border border-dashed border-yellow-400/60 bg-black/90 p-3 text-left"
                >
                    <div class="mb-2 flex items-center justify-between">
                        <p class="text-xs font-bold text-yellow-300">🎨 デザイン（この端末だけに反映）</p>
                        <button type="button" class="px-2 text-yellow-200" aria-label="とじる" @click="designOpen = false">✕</button>
                    </div>
                    <div v-for="row in designRows" :key="row.key" class="mb-2">
                        <p class="mb-1 text-[11px] font-bold text-yellow-200">{{ row.title }}</p>
                        <div class="flex flex-wrap gap-1.5">
                            <button
                                v-for="option in row.options"
                                :key="option.id"
                                type="button"
                                class="rounded-lg border px-2.5 py-1.5 text-xs font-bold"
                                :class="row.current === option.id ? 'border-yellow-300 bg-yellow-300 text-black' : 'border-yellow-400/30 bg-yellow-400/10 text-yellow-100'"
                                @click="setDesign(row.key, option.id)"
                            >{{ option.label }}</button>
                        </div>
                    </div>
                    <button type="button" class="w-full rounded-lg border border-cyan-300/60 py-1.5 text-xs font-bold text-cyan-200" @click="previewDoor">🚪 扉を あけてみる</button>
                </div>
            </template>
        </Teleport>

        <!-- ■操作の結果を知らせる一時メッセージ -->
        <div
            v-if="notice"
            class="fixed bottom-20 left-1/2 z-[2100] w-[90vw] max-w-sm -translate-x-1/2 rounded-lg border border-yellow-400/60 bg-black/85 px-4 py-3 text-center text-sm font-bold text-yellow-100"
        >
            {{ notice }}
        </div>

        <!-- ■すみかにもどそう！：前回の陣取りゲームが進行中なら、「つづきから」か「あたらしく」かを選ぶ
             ■子どもが読めるよう、ひらがな中心・短い言葉・大きなボタンにしている -->
        <div
            v-if="showWildChoice"
            class="fixed inset-0 z-[2000] flex items-center justify-center bg-black/70 p-4"
            @click.self="showWildChoice = false"
        >
            <div class="w-full max-w-sm rounded-2xl border-2 border-cyan-300 bg-[#10151c] p-5 text-center text-white shadow-[0_0_24px_rgba(0,255,255,.35)]">
                <p class="mb-4 text-2xl font-black text-cyan-300">{{ $t('どっちであそぶ？', 'How do you want to play?') }}</p>

                <div class="flex flex-col gap-3">
                    <button
                        class="rounded-xl bg-cyan-400 px-4 py-4 text-slate-900 hover:bg-cyan-300 active:scale-[.98]"
                        @click="resumeWild"
                    >
                        <span class="block text-2xl">▶</span>
                        <span class="block text-xl font-black">{{ $t('つづきから', 'Continue') }}</span>
                        <span class="block text-sm font-bold">{{ $t(resumePlaceName + 'の つづきだよ', 'Continue at ' + resumePlaceName) }}</span>
                    </button>

                    <button
                        class="rounded-xl border-2 border-cyan-300 px-4 py-4 text-cyan-100 hover:bg-white/10 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                        :disabled="cardsShort"
                        @click="goWildMap"
                    >
                        <span class="block text-2xl">🗺</span>
                        <span class="block text-xl font-black">{{ $t('あたらしく はじめる', 'Start a new game') }}</span>
                        <span class="block text-sm font-bold">{{ $t('ちずから えらぶよ', 'Pick a place on the map') }}</span>
                    </button>
                    <p v-if="cardsShort" class="text-sm font-bold text-amber-300">
                        {{ $t('あたらしく はじめるには、カードが あと' + cardsMissing + 'まい いるよ', 'To start a new game, you need ' + cardsMissing + ' more cards') }}
                    </p>
                </div>

                <button
                    class="mt-4 w-full rounded-lg border border-slate-500 px-4 py-2 text-sm font-bold hover:bg-white/10"
                    @click="showWildChoice = false"
                >
                    {{ $t('やめる', 'Cancel') }}
                </button>
            </div>
        </div>

        <!-- ■すみかにもどそう！はカードが足りないと遊べない -->
        <div
            v-if="showCardShortage"
            class="fixed inset-0 z-[2000] flex items-center justify-center bg-black/70 p-4"
            @click.self="showCardShortage = false"
        >
            <div class="w-full max-w-sm rounded-2xl border-2 border-cyan-300 bg-[#10151c] p-6 text-center text-white shadow-[0_0_24px_rgba(0,255,255,.35)]">
                <p class="mb-2 text-xl font-black text-cyan-300">{{ $t('カードが足りません', 'Not enough cards') }}</p>
                <p class="mb-1 text-sm">{{ $t('「すみかにもどそう！」は、手元の生きものカードが', 'To play "Back to our hideout!", you need') }}<br><strong>{{ $t(minCardsForWild + '枚以上', minCardsForWild + ' or more cards') }}</strong>{{ $t('ないと遊べません。', '.') }}</p>
                <p class="mb-5 text-sm text-slate-300">{{ $t('いま ', 'You have ') }}{{ personalCards }}{{ $t('枚（あと', ' (') }}{{ cardsMissing }}{{ $t('枚）', ' more needed)') }}</p>
                <div class="flex flex-col gap-2">
                    <button
                        class="rounded-lg bg-cyan-500 px-4 py-2 font-bold text-slate-900 hover:bg-cyan-400"
                        @click="$router.push({ name: 'CardLibrary' })"
                    >
                        {{ $t('カードライブラリを見る', 'Open Card Library') }}
                    </button>
                    <button
                        class="rounded-lg border border-slate-500 px-4 py-2 font-bold hover:bg-white/10"
                        @click="showCardShortage = false"
                    >
                        {{ $t('とじる', 'Close') }}
                    </button>
                </div>
            </div>
        </div>

        <!-- Door -->
        <div ref="doorEl" class="room-main-door my-8 mx-auto w-[80%] h-64 flex justify-center items-center relative">
            <div class="door-left panel bg-gray-700 h-full w-[90px] relative z-100 transition-transform duration-1000 z-20" :style="{transform: isTransitioning || doorPreview ? 'translateX(-75px)' : 'translateX(0)'}">
                <div class="door-line absolute h-full w-[2px] right-0"></div>
            </div>
            <div class="door-right panel bg-gray-700 h-full w-[90px] relative z-100 transition-transform duration-1000 z-20  " :style="{transform: isTransitioning || doorPreview ? 'translateX(75px)' : 'translateX(0)'}">
                <div class="door-line absolute h-full w-[2px] left-0"></div>
            </div>
            <div class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center z-10 bg-gray-800 bg-opacity-80 px-4 py-2 rounded-lg shadow-lg room-accent-text text-lg font-bold">
                <span class="">{{ $t('出動中', 'On mission') }}</span>
            </div>
						
        </div>

        <!-- ■アイコン：図鑑（カードライブラリ）と看板（お知らせ・みんなの声） -->
        <div class="room-icon-row">
            <RoomIconButton kind="library" :label="$t('ずかん', 'Library')" @click="$router.push({ name: 'CardLibrary' })" />
            <RoomIconButton kind="board" :label="$t('かんばん', 'Board')" @click="$router.push({ name: 'NoticeBoard' })" />
            <!-- ■スマホだけ：生き物スキャンは、上のモニターではなくこの列に出す（PCは上のモニター） -->
            <div class="room-icon-scan-wrap">
                <RoomIconButton kind="scan" :label="$t('スキャン', 'Scan')" @click="changeMode('creature-scan?from=login&return=monitor')" />
            </div>
            <FlowGuide :min-cards="minCardsForWild" />
        </div>

        <!-- ■3Dの机（「◯◯の部屋」のテーブル）。テーブルは1つだけ -->
        <div class="console-area">
            <div class="desk-3d">
                <!-- 天板 -->
                <div class="desk-top">
                    <div class="desk-monitor">
                        {{ teamEmoji }} {{ teamName }}
                    </div>
                </div>
                <!-- 机本体 -->
                <div class="desk-body">
                    <div class="desk-front"></div>
                    <div class="desk-left"></div>
                    <div class="desk-right"></div>
                    <!-- 脚 -->
                    <div class="desk-leg desk-leg-left"></div>
                    <div class="desk-leg desk-leg-right"></div>
                </div>
            </div>
        </div>
						<div
							ref="avatarEl"
							class="room-avatar-home w-[56px] sm:w-[72px] aspect-square fixed z-[500]
							rounded-full border-4 border-yellow-400 room-avatar-ring
							cursor-pointer transition-all duration-1000"
							:class="{ 'animate-pulse': !isTransitioning }"
							v-html="avatarSvg"
							@click="editProfile"
							:style="avatarTransitionStyle"
						></div>

						<!-- ■アバターの右上の角に出す、着がえボタン（バッジ）。移動中は出さない -->
						<button
							v-if="!isTransitioning"
							class="room-avatar-badge fixed z-[500] w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#0b1220] p-1 shadow-lg ring-2 ring-cyan-400"
							:aria-label="$t('アバターをかえる', 'Change avatar')"
							@click="editProfile"
						>
							<svg viewBox="0 0 64 64" class="w-full h-full" aria-hidden="true">
								<path d="M32 27 V22 A4 4 0 1 1 36 18" fill="none" stroke="#22d3ee" stroke-width="5" stroke-linecap="round"/>
								<path d="M32 27 L13 40 Q12 44 16 44 H48 Q52 44 51 40 Z" fill="none" stroke="#22d3ee" stroke-width="5" stroke-linejoin="round"/>
							</svg>
						</button>

						<!-- ■スタンプのボタン（着がえボタンの反対側）と、自分が送ったスタンプの吹き出し -->
						<template v-if="!isTransitioning">
							<button
								type="button"
								class="room-stamp-badge fixed z-[500] w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-full bg-[#0b1220] text-xs sm:text-sm shadow-lg ring-2 ring-cyan-400"
								:aria-label="$t('スタンプをおくる', 'Send a stamp')"
								@click="openStamps"
							>💬</button>
							<div v-if="myStamp" class="room-my-stamp stamp-bubble fixed z-[500]">
								<span class="text-2xl">{{ myStamp.emoji }}</span>
								<span>{{ $t(myStamp.ja, myStamp.en) }}</span>
							</div>
						</template>
						<StampPicker
							v-if="stampOpen"
							:waiting="stampWaiting"
							:sending="stampSending"
							:error="stampError"
							@close="stampOpen = false"
							@send="sendStamp"
						/>

            <!-- ■退出の確認：「はい」で、これまでどおり退出する -->
            <div
                v-if="showExitConfirm"
                class="fixed inset-0 z-[600] flex items-center justify-center bg-black/50"
                @click.self="showExitConfirm = false"
            >
                <div class="bg-white rounded-xl shadow-xl p-6 w-[300px] text-center">
                    <p class="mb-5 text-lg font-bold">{{ $t('退出しますか？', 'Do you want to quit?') }}</p>
                    <div class="flex gap-3 justify-center">
                        <button class="px-5 py-2 bg-gray-300 hover:bg-gray-400 text-gray-800 rounded-lg" @click="showExitConfirm = false">{{ $t('いいえ', 'No') }}</button>
                        <button class="px-5 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg" @click="endGame">{{ $t('はい', 'Yes') }}</button>
                    </div>
                </div>
            </div>

            <!-- Workers -->
            <div class="absolute inset-x-[4%] top-[34%] bottom-[6%] pointer-events-none">
              <template v-for="(member) in onlineTeamMembers" :key="member.uid">
								<div class="wanderer" :style="wanderStyle(member)">
									<div v-if="stampFor(member.uid)" class="stamp-bubble absolute bottom-full left-1/2 -translate-x-1/2 mb-1">
										<span class="text-2xl">{{ stampFor(member.uid).emoji }}</span>
										<span>{{ $t(stampFor(member.uid).ja, stampFor(member.uid).en) }}</span>
									</div>
									<div
										class="wanderer-inner w-[50px] aspect-square rounded-full border-2 room-worker-avatar"
										v-html="member.avatarSvg"
									>
									</div>
								</div>
              </template>
            </div>
        <!-- /div -->

    </div>
</template>
<script>
import db, { firebase } from './../../firebase.js';
import {
    MIN_CARDS_FOR_DOMINATION,
    getCurrentUser,
    countCollectionCards,
    resetCurrentUserCache
} from "@/utils/cards.js";
import { getSession, setSession, removeSession } from "@/utils/session.js";
import { fetchTotalPoints } from "@/utils/points.js";
import { isLocalEnv } from "@/utils/env.js";
import { sendDeviceStatsOnce } from "@/utils/deviceStats.js";
import RoomIconButton from "./RoomIconButton.vue";
import FlowGuide from "./FlowGuide.vue";
import StampPicker from "./StampPicker.vue";
import { STAMPS, STAMP_SHOW_MS, STAMP_COOLDOWN_MS } from "./stamps.js";
import mapSpotsSeed from "@/views/DominationGame/mapSpots.json";

// ■管理者用ページの並び：何をするページかで分ける
const DEV_LINK_GROUPS = [
    {
        title: "👤 会員・声",
        links: [
            { label: "会員の管理（新）", name: "CustAdminNew" },
            { label: "会員の管理（旧）", name: "CustAdmin" },
            { label: "みんなの声", name: "CommentsAdmin" },
            { label: "端末の集計", name: "DeviceStats" }
        ]
    },
    {
        title: "🃏 カード・生き物",
        links: [
            { label: "カードの管理", name: "CardAdmin" },
            { label: "生き物スキャン", name: "CreatureScan" },
            { label: "陣取りの地域のカード", name: "RegionCardSpec" },
            { label: "生態系レベル", name: "EcosystemLevels" }
        ]
    },
    {
        title: "🖼 ABゲーム・画像",
        links: [
            { label: "ABゲームの問題をなおす", name: "ABGameAdmin" },
            { label: "ABゲームのデモ（平塚・釧路）", name: "ABGameDemo" },
            { label: "画像のサイズ一覧", name: "ImageSizeAdmin" }
        ]
    },
    {
        title: "📖 読みもの",
        links: [
            { label: "ドキュメント", name: "Docs" }
        ]
    },
    {
        title: "🧪 くらべ（開発用）",
        links: [
            { label: "けっか くらべ", name: "ResultCompare" },
            { label: "音くらべ", name: "SoundTest" },
            { label: "食べられ方くらべ", name: "EatenCompare" },
            { label: "戻る演出くらべ", name: "ReturnEffectCompare" }
        ]
    }
];

// ■タイトル・枠・扉のデザイン（管理者が切りかえて見くらべる）。足すときは、ここと、下の CSS の .title-〇〇 / .frame-〇〇 / .door-〇〇
const TITLE_STYLES = [
    { id: "classic", label: "いままで" },
    { id: "neon", label: "ネオン看板" },
    { id: "glitch", label: "グリッチ" },
    { id: "gold", label: "ゴールド" },
    { id: "command", label: "指令室" }
];
const FRAME_STYLES = [
    { id: "hud", label: "操作パネル" },
    { id: "classic", label: "白いモニター" },
    { id: "neon", label: "ネオン管" },
    { id: "holo", label: "ホログラム" },
    { id: "metal", label: "メカ" }
];
const DOOR_STYLES = [
    { id: "classic", label: "いままで" },
    { id: "hatch", label: "宇宙船ハッチ" },
    { id: "energy", label: "エネルギー" },
    { id: "vault", label: "丸い金庫" },
    { id: "wood", label: "木のとびら" }
];

export default {
    name: "MonitorRoom",

    components: { RoomIconButton, FlowGuide, StampPicker },

    data() {
			const myTeam = getSession("myTeam");
			const currentPlayerData = JSON.parse(getSession("playerData"));
			const currentPlayerName = currentPlayerData?.name;
			const avatarSvg = this.$buildAvatar(currentPlayerData?.avatar);
		
			return {
				// ■画面に全部収まるときは、スクロールしないように固定する（入りきらないときだけスクロールできる）
				scrollLocked: true,
				floorH: 420, // 床の高さ（px）。机の下まで床が見えるよう、机の位置から決める（updateScrollLock で更新）
				status: "監視システム正常",
				isTransitioning: false,
				isDocking: false,
				avatarFrom: null,
				doorTarget: null,

				// ■仮リンク：チュートリアル見たフラグのリセット
				tutorialResetting: false,
				tutorialResetMessage: "",
				introResetting: false,
				introResetMessage: "",
				presenceTimer: null, // オンライン表示のための、1分ごとの更新タイマー
				devLinksOpen: false, // 仮リンクが開いているか（開いたときだけ画面の真ん中に出す）
				designOpen: false, // 管理者のデザイン切りかえパネル
				savedFrameStyle: localStorage.getItem("monitorFrameStyle") || "hud",
				savedDoorStyle: localStorage.getItem("monitorDoorStyle") || "classic",
				savedTitleStyle: localStorage.getItem("monitorTitleStyle") || "classic",
				doorPreview: false, // 扉の開き方を見るために、一時的にあける
				demoMessage: "",

				myTeam,
				currentPlayerName,
				currentPlayerData,
				avatarSvg,


				// ■保有カード数（Firestoreの所持カード cardInstances のうち手元にあるもの）
				personalCards: 0,
				resumeRoom: "", // 進行中の陣取りゲームのルームコード（無ければ空）
				resumePlaceName: "",
				showWildChoice: false,
				wildChecking: false,
				notice: "",
				areaProgress: { earth: 0, water: 0, air: 0 }, // 平塚のゲームの完了率（チームごと・%）
				terra: null, // ce-n.org側のtotalPoints（ハブの合計得点と同じ）。読み込み前はnull
				isLocalEnv: isLocalEnv(),
				minCardsForWild: MIN_CARDS_FOR_DOMINATION,
				showCardShortage: false,
				cardCountsLoaded: false, // 読み込み前に一瞬「NO SIGNAL」にならないように


				belugaMessage: "",

				teamMembers: [],

				// ■絵文字スタンプ
				stamps: {}, // uid → { id, at（送った時刻のミリ秒） }
				stampNow: Date.now(), // 吹き出しを時間で消すための現在時刻
				stampOpen: false,
				stampSending: false,
				stampError: false,
				stampSentAt: 0,

				showExitConfirm: false,
			};
    },

    computed: {

        // ■デザインの切りかえは管理者だけ。ほかの人は、いつも標準（操作パネルの枠・もとの扉）
        frameStyle() {
            return this.isAdmin && FRAME_STYLES.some(o => o.id === this.savedFrameStyle) ? this.savedFrameStyle : "hud";
        },
        doorStyle() {
            return this.isAdmin && DOOR_STYLES.some(o => o.id === this.savedDoorStyle) ? this.savedDoorStyle : "classic";
        },
        titleStyle() {
            return this.isAdmin && TITLE_STYLES.some(o => o.id === this.savedTitleStyle) ? this.savedTitleStyle : "classic";
        },
        designRows() {
            return [
                { key: "title", title: "タイトル", options: TITLE_STYLES, current: this.titleStyle },
                { key: "frame", title: "枠", options: FRAME_STYLES, current: this.frameStyle },
                { key: "door", title: "扉", options: DOOR_STYLES, current: this.doorStyle }
            ];
        },

        // ■仮リンクは管理者だけに見せる（users/{uid}.isAdmin が true のとき）
        isAdmin() {
            return this.currentPlayerData?.isAdmin === true;
        },

        devLinkGroups() {
            return DEV_LINK_GROUPS
        },

        // 平塚のゲーム枠の数（場所の数×3つのゲーム）
        hiratsukaSlotTotal() {
            return mapSpotsSeed.spots.filter(spot => spot.city === "hiratsuka").length * 3;
        },

        cardsShort() {
            return this.personalCards < this.minCardsForWild;
        },

        cardsMissing() {
            return this.minCardsForWild - this.personalCards;
        },


        teamName() {
            switch (this.myTeam) {
                case "earth":
                    return this.$t("土の部屋", "Earth Room");

                case "water":
                    return this.$t("水の部屋", "Water Room");

                case "air":
                    return this.$t("風の部屋", "Air Room");

                default:
                    return "";
            }
        },

        teamEmoji() {
            switch (this.myTeam) {
                case "earth":
                    return "🌱";

                case "water":
                    return "💧";

                case "air":
                    return "🍃";

                default:
                    return "";
            }
        },

        floorClass() {
            switch (this.myTeam) {
                case "earth":
                    return "earth-floor";

                case "water":
                    return "water-floor";

                case "air":
                    return "air-floor";

                default:
                    return "";
            }
        },

        teamTheme() {
            const themes = {
                // ■チームの色は、陣取りゲームのチームの色（水＝青緑・風＝緑・土＝オレンジ）にそろえる
                water: {
                    accent: "#22d3ee",
                    bgGlow: "#15324a",
                    bgDark: "#030a12",
                    titleGlow: "#2dd4bf",
                    floorTop: "#1f4a52",
                    floorBottom: "#041012",
                    floorGrid: "rgba(45,212,191,0.22)"
                },
                air: {
                    accent: "#22c55e",
                    bgGlow: "#17382a",
                    bgDark: "#040d08",
                    titleGlow: "#4ade80",
                    floorTop: "#1f5236",
                    floorBottom: "#04120a",
                    floorGrid: "rgba(34,197,94,0.24)"
                },
                earth: {
                    accent: "#fb923c",
                    bgGlow: "#3d2a17",
                    bgDark: "#0e0904",
                    titleGlow: "#fdba74",
                    floorTop: "#54392a",
                    floorBottom: "#120a05",
                    floorGrid: "rgba(251,146,60,0.22)"
                }
            };

            return themes[this.myTeam] || {
                accent: "#00ffff",
                bgGlow: "#1c2435",
                bgDark: "#05070d",
                titleGlow: "#67e8f9",
                floorTop: "#263b43",
                floorBottom: "#050b0e",
                floorGrid: "rgba(0,255,255,0.16)"
            };
        },

        themeVars() {
            return {
                "--team-accent": this.teamTheme.accent,
                "--room-accent": "#22d3ee", // モニターの枠の色（チームに関係なく、全チーム共通。モニターごとに少しずつ変える元の色）
                "--team-floor-top": this.teamTheme.floorTop,
                "--team-floor-bottom": this.teamTheme.floorBottom,
                "--team-floor-grid": this.teamTheme.floorGrid,
                "--team-bg-glow": this.teamTheme.bgGlow,
                "--team-bg-dark": this.teamTheme.bgDark,
                "--team-title-glow": this.teamTheme.titleGlow
            };
        },

				onlineTeamMembers() {
						// also cannot be same id as me
						// cenId cannot be same as currentPlayerData.cenId

						// return this.teamMembers.filter(member => member.isOnline);
						// スタンプを送ったばかりの人は、一覧の読み直し前でも出す
						return this.teamMembers.filter(member => (member.isOnline || this.stampFor(member.uid)) && member.uid !== this.currentPlayerData.uid && member.cenId !== this.currentPlayerData.cenId);
				},

				myStamp() {
						return this.stampFor(getSession("playerUid"));
				},

				stampWaiting() {
						return this.stampNow - this.stampSentAt < STAMP_COOLDOWN_MS;
				},

				avatarTransitionStyle() {
						if (this.isDocking && this.doorTarget) {
								return {
										left: `${this.doorTarget.left}px`,
										top: `${this.doorTarget.top}px`,
										bottom: "auto",
										transform: "translate(-50%, -50%) scale(0.15)",
										opacity: 0
								};
						}

						if (this.isTransitioning && this.avatarFrom) {
								return {
										left: `${this.avatarFrom.left}px`,
										top: `${this.avatarFrom.top}px`,
										bottom: "auto",
										transform: "translate(-50%, -50%) scale(1)",
										opacity: 1
								};
						}

						return {};
				}
    },

    watch: {
        // 一覧にまだない仲間（部屋を開いたあとに入った人）のスタンプが届いたら、すぐ一覧を読み直す
        stamps(stamps) {
            const known = new Set(this.teamMembers.map(member => member.uid));
            const unknown = Object.keys(stamps).some(uid => !known.has(uid) && this.stampFor(uid));
            if (unknown) {
                this.getTeamMembers()
                    .then(members => { this.teamMembers = members; })
                    .catch(error => console.warn("チームの一覧の読み直しに失敗しました:", error));
            }
        }
    },

    async mounted() {
        // ■仮リンクの外側を押したら閉じるための監視（beforeUnmountで外す）
        document.addEventListener("pointerdown", this.closeDevLinksOnOutsideClick);
        // ■画面の大きさが変わったら、スクロールできるかどうかを決め直す
        window.addEventListener("resize", this.updateScrollLock);
        this.updateScrollLock();

        // ■最終ログイン日時を毎回更新し、7日以上放置されたセッションは自動でログアウトする
        if (this.checkSessionExpired()) {
            return;
        }

        // ■名前・アバターはログイン時にキャッシュしたものを使い続けていたため、
        // ProfileEditorで保存した変更が反映されないことがあった。毎回Firestoreの最新値で上書きする
        this.refreshPlayerData();

        this.loadCardCounts();
        this.loadTerra();
        this.loadAreaProgress();
        sendDeviceStatsOnce(); // どんな端末か（粗い分類だけ）を、1日1回、数字として記録する（docs/device-stats.md）
        this.loadResumeRoom();

        // ■今モニタールームにいることを記録し、チームの一覧を1分ごとに読み直す（オンラインの判定に使う）
        this.startPresence();
        this.startStamps();

        this.teamMembers = await this.getTeamMembers();

    },

    updated() {
        this.updateScrollLock();
    },

    beforeUnmount() {
        document.removeEventListener("pointerdown", this.closeDevLinksOnOutsideClick);
        window.removeEventListener("resize", this.updateScrollLock);
        this.stopPresence();
        this.stopStamps();
    },

    methods: {
        // ■絵文字スタンプ：チームの人の users/{uid}.stamp を見張って、すぐに吹き出しを出す
        startStamps() {
            this.stopStamps();
            if (!this.myTeam) return;
            let first = true;
            this.stampUnsubscribe = db.collection("users")
                .where("team", "==", this.myTeam)
                .onSnapshot(snapshot => {
                    // 開いたあとに届いたスタンプは「届いた時刻」から数える（送った人の端末の時計がずれていても出る）
                    const changed = new Set(snapshot.docChanges().filter(c => c.type === "modified").map(c => c.doc.id));
                    const now = Date.now();
                    const stamps = {};
                    snapshot.docs.forEach(doc => {
                        const stamp = doc.data().stamp;
                        if (!stamp?.at) return;
                        const at = stamp.at.toMillis();
                        const before = this.stamps[doc.id];
                        let shownAt = at;
                        if (before && before.at === at) shownAt = before.shownAt;
                        else if (!first && changed.has(doc.id)) shownAt = now;
                        stamps[doc.id] = { id: stamp.id, at, shownAt };
                    });
                    first = false;
                    this.stampNow = now;
                    this.stamps = stamps;
                }, error => console.warn("スタンプの読み込みに失敗しました:", error));
            this.stampTimer = setInterval(() => { this.stampNow = Date.now(); }, 1000);
        },

        stopStamps() {
            if (this.stampUnsubscribe) this.stampUnsubscribe();
            clearInterval(this.stampTimer);
            this.stampUnsubscribe = null;
        },

        // 表示中のスタンプ（一覧にないもの・時間がたったものは出さない）
        stampFor(uid) {
            const sent = this.stamps[uid];
            // 端末の時計のずれで未来の時刻になることもあるので、差の大きさで見る
            if (!sent || Math.abs(this.stampNow - sent.shownAt) > STAMP_SHOW_MS) return null;
            return STAMPS.find(stamp => stamp.id === sent.id) || null;
        },

        openStamps() {
            this.stampError = false;
            this.stampNow = Date.now();
            this.stampOpen = true;
        },

        async sendStamp(id) {
            const uid = getSession("playerUid");
            if (!uid || this.stampSending || this.stampWaiting) return;
            this.stampSending = true;
            this.stampError = false;
            try {
                // 最新の1つだけを上書きする（履歴は残さない）
                const write = db.collection("users").doc(uid).update({
                    stamp: { id, at: firebase.firestore.Timestamp.now() }
                });
                // 電波がないと、書き込みは終わらないまま待ち続けるので、8秒であきらめて知らせる
                await Promise.race([
                    write,
                    new Promise((resolve, reject) => setTimeout(() => reject(new Error("timeout")), 8000))
                ]);
                this.stampSentAt = Date.now();
                this.stampNow = this.stampSentAt;
                this.stampOpen = false;
            } catch (error) {
                console.warn("スタンプの送信に失敗しました:", error);
                this.stampError = true;
            } finally {
                this.stampSending = false;
            }
        },

        // ■オンライン表示：モニタールームにいる間、入室時刻を1分ごとに更新する（10分以内なら「オンライン」）
        // 以前は、イントロを終えた時の1回しか記録していなかったため、時間がたつと他の人から見えなくなっていた
        startPresence() {
            this.stopPresence();
            const uid = getSession("playerUid");
            if (!uid) return;

            const beat = () => {
                db.collection("users").doc(uid)
                    .update({ enteredMonitorRoomAt: firebase.firestore.Timestamp.now() })
                    .catch(error => console.warn("入室時刻の更新に失敗しました:", error));
            };
            beat();
            this.presenceTimer = setInterval(async () => {
                beat();
                try {
                    this.teamMembers = await this.getTeamMembers();
                } catch (error) {
                    console.warn("チームの一覧の読み直しに失敗しました:", error);
                }
            }, 60 * 1000);
        },

        stopPresence() {
            if (this.presenceTimer) {
                clearInterval(this.presenceTimer);
                this.presenceTimer = null;
            }
        },

        // ■中身が画面より小さいときは、スクロールを止める（大きいときだけスクロールできる）
        updateScrollLock() {
            const room = this.$refs.room;
            if (!room) return;
            this.scrollLocked = room.scrollHeight <= room.clientHeight + 1;

            // ■床が、机の下にかぶさって見えるよう、机の位置から床の高さを決める（斜めに倒すので、見える高さは約半分になる）
            const desk = room.querySelector(".console-area");
            if (desk) {
                const floorH = Math.max(300, Math.round((room.clientHeight - desk.offsetTop + 100) * 3.1));
                if (Math.abs(floorH - this.floorH) > 2) this.floorH = floorH;
            }
        },

        // ■仮リンクのパネルが開いているとき、そのパネルの外側を押したら閉じる
        closeDevLinksOnOutsideClick(event) {
            const panel = this.$refs.devLinks;
            if (!panel || !panel.open || panel.contains(event.target)) return;
            panel.open = false;
        },

        // ■デモ：レベル4のカードが出た、保存されている試合を、けっかの画面で開く（見るだけ）
        async openDemoLv4Game() {
            this.demoMessage = "";
            try {
                const snapshot = await db.collection("gameResults").orderBy("createdAt", "desc").limit(60).get();
                const doc = snapshot.docs.find(d => {
                    const game = d.data();
                    // 3チームすべてがカードを置いた試合（風だけ置いていない試合は、デモにしない）
                    const teams = new Set();
                    Object.values(game.tierTeam || {}).forEach(teamCounts => Object.keys(teamCounts).forEach(team => teams.add(team)));
                    return game.tierTeam && game.tierTeam[4] && teams.size >= 3 && Array.isArray(game.moves) && game.moves.length && game.slot && game.slot.habitat;
                });
                if (!doc) {
                    this.demoMessage = this.$t("レベル4が出て、3チームすべてが置いた試合は、まだないよ", "No match yet where a Level 4 card came out and all 3 teams placed cards");
                    return;
                }
                localStorage.setItem("dominationViewResult", doc.id);
                this.$router.push("/dominationGame");
            } catch (e) {
                console.error("デモの試合を読めませんでした", e);
                this.demoMessage = this.$t("デモの試合を読めませんでした", "Could not load the demo match");
            }
        },

        // ■テスト用：地図のチュートリアル（動画）を見たフラグ（users/{uid}.tutorialCleared）を消して、また見られるようにする
        async resetTutorialFlags() {
            this.tutorialResetting = true;
            this.tutorialResetMessage = "";
            try {
                const user = await getCurrentUser();
                if (!user) throw new Error("ユーザーが見つかりません");
                await db.collection("users").doc(user.uid).update({ tutorialCleared: {} });
                this.tutorialResetMessage = this.$t("消しました。次に地図で地域を選ぶと動画が流れます", "Cleared. The tutorial video will play next time you pick a region on the map");
            } catch (error) {
                console.error("チュートリアルフラグの削除に失敗しました:", error);
                this.tutorialResetMessage = this.$t("消せませんでした。通信状況を確認してください", "Could not clear it. Please check your connection");
            } finally {
                this.tutorialResetting = false;
            }
        },

        // ■仮リンク：イントロ初回フラグを消す（次にログインしたとき、イントロの動画から始まる）
        // ■チームはそのまま残す（イントロ側で、既にチームが決まっている人はチーム決めをスキップする）
        async resetIntroFlag() {
            this.introResetting = true;
            this.introResetMessage = "";
            try {
                const user = await getCurrentUser();
                if (!user) throw new Error("ユーザーが見つかりません");
                await db.collection("users").doc(user.uid).update({ introCompleted: false });
                this.introResetMessage = this.$t("消しました。次にログインすると、イントロの動画から始まります（チームはそのまま）", "Cleared. Next login starts with the intro video (team stays the same)");
            } catch (error) {
                console.error("イントロフラグの削除に失敗しました:", error);
                this.introResetMessage = this.$t("消せませんでした。通信状況を確認してください", "Could not clear it. Please check your connection");
            } finally {
                this.introResetting = false;
            }
        },

        // ■ProfileEditor等で更新された名前・アバターをFirestoreから取り直し、
        // 表示中のデータとセッションキャッシュの両方を最新化する
        async refreshPlayerData() {
            try {
                const user = await getCurrentUser();
                if (!user) return;
                this.currentPlayerData = user;
                this.currentPlayerName = user.name;
                this.avatarSvg = this.$buildAvatar(user.avatar);
                setSession("playerData", JSON.stringify(user));
                // チームが変わっていたら、部屋・仲間・スタンプも新しいチームにする
                if (user.team && user.team !== this.myTeam) {
                    this.myTeam = user.team;
                    setSession("myTeam", user.team);
                    this.startStamps();
                    this.teamMembers = await this.getTeamMembers();
                }
            } catch (error) {
                console.error("プレイヤー情報の更新に失敗しました:", error);
            }
        },

        // ■最後に遊んだ陣取りゲーム：この端末のルームコード（DominationGameが最後に参加・作成したもの）が、
        //   進行中（終了していない）なら、すみかにもどそう！で「前回の場所へもどる」を選べるようにする。入室時に1回だけ確認する
        async loadResumeRoom() {
            try {
                const roomCode = localStorage.getItem("dominationRoomCode");
                if (!roomCode) return;
                const doc = await db.collection("dominationGames").doc(roomCode).get();
                const data = doc.exists ? doc.data() : null;
                if (!data || !Array.isArray(data.tiles) || !data.tiles.length || data.gameState === "finished") return;

                // ■地図のゲーム枠は、遊んでいる本人だけが「つづきから」できる（ほかの人の枠には入れない）
                if (data.ownerUid) {
                    const user = await getCurrentUser();
                    if (!user || user.uid !== data.ownerUid) return;
                }

                // ■場所：地図から入った場所（この端末のメモ）を優先し、無ければルームに保存された場所
                let local = null;
                try { local = JSON.parse(localStorage.getItem("dominationPlace")); } catch (e) { local = null; }
                const place = local || data.place;
                this.resumePlaceName = (place && (place.spotName || place.cityName)) || this.$t("前回の陣取りゲーム", "your last game");

                this.resumeRoom = roomCode;
            } catch (error) {
                console.error("進行中の陣取りゲームの確認に失敗しました:", error);
            }
        },

        // ■地球のモニターに出す「かんりょうりつ」：平塚のゲーム枠（場所×3）のうち、チームごとに、勝った枠の割合。
        //   mapSlots（地図に出している、枠のようす）から数える。まだ誰も遊んでいなければ0%
        async loadAreaProgress() {
            try {
                const snapshot = await db.collection("mapSlots").where("city", "==", "hiratsuka").get();
                const wins = { earth: 0, water: 0, air: 0 };
                snapshot.docs.forEach(doc => {
                    const data = doc.data();
                    if (data.state === "finished" && data.humanWon !== false && wins[data.winnerTeam] !== undefined) wins[data.winnerTeam]++;
                });
                const percent = count => Math.round((count / this.hiratsukaSlotTotal) * 100);
                this.areaProgress = { earth: percent(wins.earth), water: percent(wins.water), air: percent(wins.air) };
            } catch (error) {
                console.error("平塚のかんりょうりつの取得に失敗しました:", error);
            }
        },

        // ■テラ：ハブサイトと同じく、ce-n.orgのfindMeから合計ポイントを取る（Firestoreには持たない）
        async loadTerra() {
            try {
                const cenId = getSession("loginCenId");
                if (!cenId) return;
                this.terra = await fetchTotalPoints(cenId);
            } catch (error) {
                console.error("テラ（ポイント）の取得に失敗しました:", error);
            }
        },

        async loadCardCounts() {
            try {
                const user = await getCurrentUser();
                if (!user) return;
                this.personalCards = await countCollectionCards({ ownerUid: user.uid });
                this.cardCountsLoaded = true;
            } catch (error) {
                console.error("保有カード数の取得に失敗しました:", error);
            }
        },

        // ■すみかにもどそう！：手元のカードが一定枚数以上ないと遊べない
        // ■すみかにもどそう！
        //   前回の陣取りゲームが進行中なら、まず選択モーダル（前回の場所へもどる／地図をひらく）を出す。
        //   進行中の続きはカードが盤面に出ていて手元の枚数が減っているので、枚数が足りなくてももどれるようにしている。
        //   枚数・進行中のゲームはどちらも入室時に確認済みの値を使い、押したときに通信しない（読み込み前だけ待つ）
        async goWild() {
            if (this.wildChecking || this.isTransitioning) return;

            if (!this.cardCountsLoaded) {
                this.wildChecking = true;
                try {
                    await this.loadCardCounts();
                } finally {
                    this.wildChecking = false;
                }
                if (!this.cardCountsLoaded) {
                    this.showNotice(this.$t("カードの枚数を確認できませんでした。通信状況を確認して、もう一度押してください", "Could not check your card count. Please check your connection and press again"));
                    return;
                }
            }

            if (this.resumeRoom) {
                this.showWildChoice = true;
                return;
            }
            this.goWildMap();
        },

        // ■地図をひらく（新しく始める）：手元のカードが足りなければ案内を出す
        goWildMap() {
            this.showWildChoice = false;
            if (this.cardsShort) {
                this.showCardShortage = true;
                return;
            }
            this.changeMode('dominationMap');
        },

        // ■前回の場所へもどる：地図・チュートリアルを飛ばして陣取りゲームに入る（続きなのでカード枚数のチェックはしない）
        resumeWild() {
            this.showWildChoice = false;
            this.changeMode('dominationGame');
        },

        showNotice(message) {
            this.notice = message;
            clearTimeout(this.noticeTimer);
            this.noticeTimer = setTimeout(() => { this.notice = ""; }, 4000);
        },

        goRepair() {
            if (this.personalCards < 2) {
                this.status = "カード不足";
                return;
            }

            this.status = "生きもの修復へ";

            // this.$router.push("/repair");
        },

        goCave() {
            this.status = "洞窟探検へ";

            // this.$router.push("/cave");
        },

        goTeamRoom() {
            if (!this.myTeam) {
                this.status = "アクセス拒否：属性未決定";
                return;
            }

            switch (this.myTeam) {
                case "earth":
                    // this.$router.push("/earth-room");
                    break;

                case "water":
                    // this.$router.push("/water-room");
                    break;

                case "air":
                    // this.$router.push("/air-room");
                    break;
            }
        },
        setDesign(key, id) {
            const name = key[0].toUpperCase() + key.slice(1); // frame → Frame
            this[`saved${name}Style`] = id;
            localStorage.setItem(`monitor${name}Style`, id);
        },
        previewDoor() {
            this.doorPreview = true;
            setTimeout(() => { this.doorPreview = false; }, 1800);
        },
        changeMode(mode) {
            if (this.isTransitioning) {
                return;
            }

            const avatarEl = this.$refs.avatarEl;
            const doorEl = this.$refs.doorEl;

            if (avatarEl && doorEl) {
                const avatarRect = avatarEl.getBoundingClientRect();
                const doorRect = doorEl.getBoundingClientRect();

                // 現在のアバターの見た目の位置を、bottom基準からpx指定のtop/leftに
                // 一度固定してから動かすことで、auto→数値の瞬間移動を防ぐ
                this.avatarFrom = {
                    left: avatarRect.left + avatarRect.width / 2,
                    top: avatarRect.top + avatarRect.height / 2
                };
                this.doorTarget = {
                    left: doorRect.left + doorRect.width / 2,
                    top: doorRect.top + doorRect.height / 2
                };

                this.isTransitioning = true;

                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        this.isDocking = true;
                    });
                });
            } else {
                this.isTransitioning = true;
            }

            setTimeout(() => {
                this.isTransitioning = false;
                this.isDocking = false;
                this.avatarFrom = null;
                this.doorTarget = null;
                this.$router.push(`/${mode}`);
            }, 1500); // 1秒後に遷移
        },
        hashSeed(str) {
            let hash = 0;

            for (let i = 0; i < str.length; i++) {
                hash = (hash << 5) - hash + str.charCodeAt(i);
                hash |= 0;
            }

            return Math.abs(hash);
        },
        seededRandom(seed, index) {
            const x = Math.sin(seed + index * 7919) * 10000;

            return x - Math.floor(x);
        },
        wanderStyle(member) {
            const seed = this.hashSeed(member.uid || member.cenId || "wanderer");
            const rand = index => this.seededRandom(seed, index);
            const pct = (min, max, index) => `${(min + rand(index) * (max - min)).toFixed(1)}%`;

            return {
                "--p0x": pct(5, 80, 1), // 端で吹き出しが切れないように、少し内側を歩く
                "--p0y": pct(0, 80, 2),
                "--p1x": pct(5, 80, 3),
                "--p1y": pct(0, 80, 4),
                "--p2x": pct(5, 80, 5),
                "--p2y": pct(0, 80, 6),
                "--p3x": pct(5, 80, 7),
                "--p3y": pct(0, 80, 8),
                "--wander-duration": `${(16 + rand(9) * 10).toFixed(1)}s`,
                "--wander-delay": `-${(rand(10) * 14).toFixed(1)}s`
            };
        },
        async getTeamMembers() {
            const snapshot = await db
                .collection("users")
                .where("team", "==", this.myTeam)
                .get();

            return snapshot.docs.map(doc => {
                const user = doc.data();
                const enteredAt = user.enteredMonitorRoomAt?.seconds * 1000;
                const isOnline = enteredAt && Date.now() - enteredAt <= 10 * 60 * 1000; 
                // const isOnline = enteredAt && Date.now() - enteredAt <= 200 * 60 * 60 * 1000; 

                return {
                    ...user,
                    // uid の項目がない会員もいるので、必ず文書のID（＝uid）を使う。ないと、その人のスタンプが出ない
                    uid: doc.id,
                    avatarSvg: this.$buildAvatar(user.avatar),
                    isOnline
                };
            });
        },
        editProfile() {
					this.$router.push({
							name: "ProfileEditor",
							query: {cenId: this.currentPlayerData.cenId}
					});
        },
				// ■保存されているログイン日時が7日以上前なら自動ログアウトする。
				// 期限内であれば、今回のアクセスとして日時を更新して続行する
				checkSessionExpired() {
					const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
                    // ■会員IDと会員情報を取得:26.10.11
                    const loginCenId = getSession("loginCenId");
                    const playerData = getSession("playerData");
                    // ■会員IDまたは会員情報がない場合はエラー画面へ:26.10.11
                    if (!loginCenId || !playerData) {
                        console.warn("会員情報がありません。アクセスエラー！");
                        this.$router.replace({ name: "Error" });
                        return true;
                    }

					const storedLoginDate = getSession("loginDate");

					if (storedLoginDate && Date.now() - Number(storedLoginDate) > SEVEN_DAYS_MS) {
						this.logout();
						return true;
					}

					setSession("loginDate", String(Date.now()));
					return false;
				},

				logout() {
					removeSession("playerUid");
					removeSession("playerData");
					removeSession("myTeam");
					removeSession("loginCenId");
					removeSession("loginDate");
					resetCurrentUserCache();
					this.$router.push({ name: "LoginPage" });
				},

				// ■プロフィールメニューの「ゲームを終了する」。ログアウトした上で、
				// ce-n.org側の会員プロフィールページへ送る
				endGame() {
					const cenId = this.currentPlayerData?.cenId || getSession("loginCenId");

					removeSession("playerUid");
					removeSession("playerData");
					removeSession("myTeam");
					removeSession("loginCenId");
					removeSession("loginDate");
					resetCurrentUserCache();

					if (cenId) {
						window.location.href = `https://www.ce-n.org/hui-yuan-purohuiru/${cenId}`;
					} else {
						this.$router.push({ name: "LoginPage" });
					}
				}
    }
};
</script>
<style scoped>
  .room-bg{
      background: radial-gradient(circle at center, var(--team-bg-glow, #1c2435), var(--team-bg-dark, #05070d));
      transition: background 1s ease;
  }

  .room-title{
      /* 2行（SECRET BASE ／ CONTROL ROOM）で、まん中に置く。左上の「退出ボタン」と重ならないように左右に余白をとる */
      text-align: center;
      padding: 0 4.5rem;
      font-size: clamp(1.25rem, 5vw, 1.875rem);
      line-height: 1.2;
      position: relative;
  }
  /* (DEMO) は、タイトルの2行を崩さないように、タイトルの下にずらして出す（手元の開発環境だけ） */
  .room-title .demo-badge{
      position: absolute;
      left: 50%;
      top: 100%;
      transform: translateX(-50%);
      margin: 2px 0 0;
      font-size: 11px;
      padding: 0 6px;
      white-space: nowrap;
  }
  .room-title{
      /* 色と光る文字（テーマで変わる） */
      color: var(--team-title-glow, #67e8f9);
      filter: drop-shadow(0 0 12px var(--team-accent, #00ffff));
      transition: color 1s ease, filter 1s ease;
  }

  .room-accent-text{
      color: var(--team-accent, #00ffff);
  }

  .room-console{
      box-shadow: 0 0 15px var(--team-accent, cyan);
      transition: box-shadow 1s ease;
  }

  .door-line{
      background: var(--team-accent, #0ff);
      transition: background 1s ease;
  }

/* 左上の帰還ボタン */
.return-button {
    position: fixed;
    top: 16px;
    left: 16px;
    z-index: 3000;

    padding: 6px 2px;
    color: #ffffff;
    background: rgba(15, 80, 55, 0.95);
    border: 2px solid #5ee8a5;
    border-radius: 10px;

    font-size: 12px;
    font-weight: bold;
    cursor: pointer;

    box-shadow: 0 0 12px rgba(94, 232, 165, 0.4);
    transition: background 0.2s, transform 0.2s;
}
@media (max-width: 640px) { .return-button { left: 8px; }}

.return-button:hover {
    background: #176b48;
    transform: scale(1.05);
}
  .room-avatar-ring{
      box-shadow: 0 0 0 4px var(--team-accent, #3b82f6), 0 0 10px var(--team-accent, #3b82f6), 0 0 25px var(--team-accent, #3b82f6);
      /* ■このセレクタの方がTailwindのtransition-allより後にCDNから注入され、
         transitionプロパティ自体を上書き（box-shadowだけに絞られる）してしまい、
         アバターの位置・拡大縮小・透明度が一切アニメーションしない不具合があった。
         ここで必要なプロパティを明示的にすべて含めて解決する */
      transition: box-shadow 1s ease, left 1s ease, top 1s ease, transform 1s ease, opacity 1s ease;
  }

  /* ■自分のアバターは、右上（タイトルの右横）。洞窟へ行くときは、ここからドアへ動く（left・top で動かすので、置き場所も left・top） */
  .room-avatar-home{
      --avatar-x: calc(100% - 40px);
      left: var(--avatar-x);
      top: 48px;
      transform: translate(-50%, -50%);
  }
  .room-avatar-badge{
      left: calc(100% - 66px);
      top: 72px;
      transform: translate(-50%, -50%);
  }
  .room-stamp-badge{
      left: calc(100% - 14px);
      top: 72px;
      transform: translate(-50%, -50%);
  }
  .room-my-stamp{
      right: 6px;
      top: 90px;
  }
  .stamp-bubble{
      display: flex;
      flex-direction: column;
      align-items: center;
      white-space: nowrap;
      padding: 2px 8px 4px;
      border-radius: 12px;
      background: #fff;
      color: #1e293b;
      font-size: 11px;
      font-weight: 700;
      line-height: 1.3;
      box-shadow: 0 2px 8px rgba(0,0,0,.5);
  }
  /* 歩いている人の吹き出しは、ボタンや机に隠れないよう手前に出す */
  .wanderer .stamp-bubble{
      z-index: 400;
      pointer-events: none;
  }
  @media (min-width: 640px){
      .room-stamp-badge{ left: calc(100% - 22px); top: 86px; }
      .room-my-stamp{ right: 20px; top: 106px; }
      /* 左上の退出ボタンと向かい合うように、右端につめる（端から16px） */
      .room-avatar-home{ --avatar-x: calc(100% - 56px); top: 56px; }
      .room-avatar-badge{ left: calc(100% - 90px); top: 86px; }
  }

  /* 他ユーザーが画面上をふわふわ歩き回る演出 */
  .wanderer{
      position: absolute;
      width: 50px;
      height: 50px;
      animation: wander var(--wander-duration, 20s) ease-in-out infinite;
      animation-delay: var(--wander-delay, 0s);
  }

  @keyframes wander{
      0%   { left: var(--p0x); top: var(--p0y); }
      25%  { left: var(--p1x); top: var(--p1y); }
      50%  { left: var(--p2x); top: var(--p2y); }
      75%  { left: var(--p3x); top: var(--p3y); }
      100% { left: var(--p0x); top: var(--p0y); }
  }

  .wanderer-inner{
      width: 100%;
      height: 100%;
      animation: bob 2.4s ease-in-out infinite;
  }

  @keyframes bob{
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-6px); }
  }

  .room-worker-avatar{
      border-color: var(--team-accent, #60a5fa);
      box-shadow: 0 0 8px var(--team-accent, #60a5fa);
      transition: border-color 1s ease, box-shadow 1s ease;
  }

  .monitor{
      position:relative;
      width:min(260px,17.5vw);
      min-width:120px;
      /* height:min(140px,12vw); */
      height: auto;
      min-height:70px;

      border:4px solid #cbd5e1;
      background:#001d24;
      box-shadow:0 0 20px rgba(203,213,225,.45);
      cursor:pointer;
      overflow:hidden;

      display:flex;
      justify-content:center;
      align-items:center;
      white-space:nowrap;
      color:var(--team-accent, #00ffff);
      font-size:clamp(12px,1.5vw,24px);
      font-weight:bold;
      text-shadow:0 0 5px var(--team-accent, #0ff),0 0 15px var(--team-accent, #0ff);
      text-align:center;
      padding:0.5em 0;
      transition: border-color 1s ease, box-shadow 1s ease, color 1s ease, text-shadow 1s ease;
  }
  .monitor::before {
      content: "";
      position: absolute;
      inset: 0;
      background:
          repeating-linear-gradient(
              to bottom,
              transparent 0px,
              transparent 3px,
              rgba(255,255,255,.04) 4px
          );
      pointer-events: none;
  }

  .monitor::after {
      content: "";
      position: absolute;
      left: 0;
      width: 100%;
      height: 4px;
      background: var(--team-accent, #0ff);
      box-shadow: 0 0 15px var(--team-accent, #0ff);
      animation: scan 2s linear infinite;
  }

  @keyframes scan {
      from {
          top: -4px;
      }

      to {
          top: calc(100% + 4px);
      }
      
  }
  /* ■モニターの枠（操作パネル風）：
       ・チームの色の細い枠を、光の帯が2つ、ぐるぐる回る
       ・四すみのカギ括弧（.hud）が、ねらいを定めるように開いたり閉じたりする
       ・上の辺の小さなバーが伸び縮みし、ときどき画面に光が斜めに走る */
  .frame-hud .monitor:not(.offline){
      border: 2px solid transparent;
      border-radius: 14px;
      padding: 14px 6px 12px; /* 上のバーと四すみのカギ括弧が、文字に重ならないように */
      background:
          radial-gradient(ellipse at 50% 0%, color-mix(in srgb, var(--team-accent, #0ff) 28%, transparent), transparent 65%) padding-box,
          linear-gradient(color-mix(in srgb, var(--team-accent, #0ff) 11%, transparent) 1px, transparent 1px) 0 0 / 14px 14px padding-box,
          linear-gradient(90deg, color-mix(in srgb, var(--team-accent, #0ff) 11%, transparent) 1px, transparent 1px) 0 0 / 14px 14px padding-box,
          linear-gradient(#001a22, #001016) padding-box,
          conic-gradient(from var(--frame-angle),
              color-mix(in srgb, var(--team-accent, #0ff) 35%, #04121a) 0deg 80deg,
              var(--team-accent, #0ff) 135deg, #fff 160deg,
              color-mix(in srgb, var(--team-accent, #0ff) 35%, #04121a) 180deg 260deg,
              var(--team-accent, #0ff) 315deg, #fff 340deg,
              color-mix(in srgb, var(--team-accent, #0ff) 35%, #04121a) 360deg) border-box;
      animation:
          frame-run 3.5s linear infinite,
          frame-glow 2.8s ease-in-out infinite;
      animation-delay: var(--frame-delay, 0s);
      transition: transform .15s ease;
  }
  .monitor-room button.monitor:not(.offline):active{ transform: scale(.96); }
  .monitor-team{ --frame-delay: -.9s; }
  .monitor-cave{ --frame-delay: -1.8s; }
  .monitor-wild{ --frame-delay: -2.6s; }

  /* 走査線は、線ではなく、うすい光の帯にする */
  .frame-hud .monitor:not(.offline)::after{
      height: 26px;
      background: linear-gradient(to bottom, transparent, color-mix(in srgb, var(--team-accent, #0ff) 30%, transparent));
      border-bottom: 1px solid var(--team-accent, #0ff);
      box-shadow: none;
      opacity: .75;
      animation-duration: 3s;
      pointer-events: none;
  }

  .hud{ display: none; }
  .frame-hud .hud{
      display: block;
      --c: var(--team-accent, #0ff);
      position: absolute;
      inset: 4px;
      pointer-events: none;
      background:
          linear-gradient(var(--c), var(--c)) left top / 16px 3px,
          linear-gradient(var(--c), var(--c)) left top / 3px 16px,
          linear-gradient(var(--c), var(--c)) right top / 16px 3px,
          linear-gradient(var(--c), var(--c)) right top / 3px 16px,
          linear-gradient(var(--c), var(--c)) left bottom / 16px 3px,
          linear-gradient(var(--c), var(--c)) left bottom / 3px 16px,
          linear-gradient(var(--c), var(--c)) right bottom / 16px 3px,
          linear-gradient(var(--c), var(--c)) right bottom / 3px 16px;
      background-repeat: no-repeat;
      filter: drop-shadow(0 0 4px var(--c));
      animation: hud-lock 2.8s ease-in-out infinite;
      animation-delay: var(--frame-delay, 0s);
  }
  .frame-hud .hud::before{
      content: "";
      position: absolute;
      top: 0;
      left: 50%;
      width: 34%;
      height: 3px;
      border-radius: 2px;
      background: var(--c);
      transform: translateX(-50%);
      animation: hud-bar 2.8s ease-in-out infinite;
      animation-delay: var(--frame-delay, 0s);
  }
  .frame-hud .hud::after{
      content: "";
      position: absolute;
      inset: -4px;
      background: linear-gradient(115deg, transparent 40%, rgba(255,255,255,.22) 50%, transparent 60%) no-repeat;
      background-size: 250% 100%;
      animation: hud-sheen 5s ease-in-out infinite;
      animation-delay: var(--frame-delay, 0s);
  }
  .frame-hud .monitor.offline .hud{ display: none; }

  @property --frame-angle {
      syntax: "<angle>";
      inherits: false;
      initial-value: 0deg;
  }
  @keyframes frame-run {
      to { --frame-angle: 360deg; }
  }
  @keyframes frame-glow {
      0%, 100% { box-shadow: 0 0 10px color-mix(in srgb, var(--team-accent, #0ff) 45%, transparent), inset 0 0 14px color-mix(in srgb, var(--team-accent, #0ff) 25%, transparent); }
      50% { box-shadow: 0 0 24px var(--team-accent, #0ff), inset 0 0 22px color-mix(in srgb, var(--team-accent, #0ff) 40%, transparent); }
  }
  @keyframes hud-lock {
      0%, 100% { inset: 4px; }
      50% { inset: 7px; }
  }
  @keyframes hud-bar {
      0%, 100% { width: 22%; opacity: .6; }
      50% { width: 48%; opacity: 1; }
  }
  @keyframes hud-sheen {
      0%, 55% { background-position: 150% 0; }
      85%, 100% { background-position: -50% 0; }
  }

  /* ---------- タイトル：ネオン看板 ---------- */
  .title-neon .room-title{ filter: none; }
  .title-neon .title-text{
      display: inline-block;
      color: #fff;
      animation: title-neon 3.5s linear infinite;
  }
  @keyframes title-neon {
      0%, 8%, 12%, 100% { text-shadow: 0 0 4px #fff, 0 0 10px var(--team-accent, #0ff), 0 0 22px var(--team-accent, #0ff), 0 0 40px var(--team-accent, #0ff); }
      10% { text-shadow: 0 0 2px var(--team-accent, #0ff); }
  }

  /* ---------- タイトル：グリッチ（ときどき、色がずれてふるえる） ---------- */
  .title-glitch .room-title{ filter: none; }
  .title-glitch .title-text{
      display: inline-block;
      color: #eafffb;
      animation: title-glitch 2.6s steps(1) infinite;
  }
  @keyframes title-glitch {
      0%, 100% { text-shadow: 2px 0 #ff2d75, -2px 0 #00e5ff; transform: none; }
      62% { text-shadow: 6px 0 #ff2d75, -6px 0 #00e5ff; transform: translateX(-3px) skewX(-8deg); }
      66% { text-shadow: -5px 0 #ff2d75, 5px 0 #00e5ff; transform: translateX(3px) skewX(6deg); }
      70% { text-shadow: 2px 0 #ff2d75, -2px 0 #00e5ff; transform: none; }
      88% { text-shadow: 0 -3px #ff2d75, 0 3px #00e5ff; transform: translateY(1px); }
      91% { text-shadow: 2px 0 #ff2d75, -2px 0 #00e5ff; transform: none; }
  }

  /* ---------- タイトル：ゴールド（光が横切る） ---------- */
  .title-gold .room-title{ filter: drop-shadow(0 3px 0 #5a3d00) drop-shadow(0 0 10px rgba(255,200,60,.6)); }
  .title-gold .title-text{
      display: inline-block;
      color: transparent;
      background: linear-gradient(110deg, #b8860b 20%, #ffe58a 40%, #fff 50%, #ffe58a 60%, #b8860b 80%);
      background-size: 250% 100%;
      -webkit-background-clip: text;
      background-clip: text;
      animation: title-shine 3s linear infinite;
  }
  @keyframes title-shine {
      from { background-position: 150% 0; }
      to { background-position: -100% 0; }
  }

  /* ---------- タイトル：指令室（両わきのカギ括弧と、走るライン） ---------- */
  .title-command .title-text{
      display: inline-block;
      position: relative;
      padding: 0 .5em 5px;
      font-family: ui-monospace, Menlo, monospace;
      font-size: .82em;
      letter-spacing: .08em;
      border-left: 3px solid currentColor;
      border-right: 3px solid currentColor;
  }
  .title-command .title-text::after{
      content: "";
      position: absolute;
      left: 0;
      bottom: 0;
      width: 30%;
      height: 3px;
      background: currentColor;
      animation: title-line 1.8s ease-in-out infinite alternate;
  }
  @keyframes title-line {
      from { left: 0; }
      to { left: 70%; }
  }

  /* ---------- 枠：ネオン管 ---------- */
  .frame-neon .monitor:not(.offline){
      border: 3px solid var(--team-accent, #0ff);
      border-radius: 22px;
      background: #05060d;
      color: #fff;
      animation: neon-flicker 4s linear infinite;
      animation-delay: var(--frame-delay, 0s);
  }
  .frame-neon .monitor:not(.offline)::before,
  .frame-neon .monitor:not(.offline)::after{ display: none; }
  @keyframes neon-flicker {
      0%, 7%, 11%, 100% { box-shadow: 0 0 4px #fff, 0 0 14px var(--team-accent, #0ff), 0 0 30px var(--team-accent, #0ff), inset 0 0 14px var(--team-accent, #0ff); }
      9% { box-shadow: 0 0 2px var(--team-accent, #0ff), inset 0 0 4px var(--team-accent, #0ff); }
      55% { box-shadow: 0 0 6px #fff, 0 0 24px var(--team-accent, #0ff), 0 0 46px var(--team-accent, #0ff), inset 0 0 22px var(--team-accent, #0ff); }
  }

  /* ---------- 枠：ホログラム（半透明で、ふわふわ浮く） ---------- */
  .frame-holo .monitor:not(.offline){
      border: 1px solid transparent;
      border-radius: 6px;
      background:
          linear-gradient(rgba(10,40,60,.55), rgba(10,20,45,.35)) padding-box,
          linear-gradient(var(--frame-angle), #7df9ff, #b69cff, #ff9ce5, #fff59c, #7df9ff) border-box;
      box-shadow: 0 10px 18px -6px var(--team-accent, #0ff), inset 0 0 26px rgba(125,249,255,.25);
      animation: holo-float 3.4s ease-in-out infinite, frame-run 6s linear infinite;
      animation-delay: var(--frame-delay, 0s);
  }
  .frame-holo .monitor:not(.offline)::after{ height: 1px; opacity: .8; animation-duration: 1.6s; }
  @keyframes holo-float {
      0%, 100% { translate: 0 0; }
      50% { translate: 0 -5px; }
  }

  /* ---------- 枠：メカ（金属のふちと、ねじと、点滅ランプ） ---------- */
  .frame-metal .monitor:not(.offline){
      border: 9px solid transparent;
      border-radius: 10px;
      background:
          linear-gradient(#06140f, #06140f) padding-box,
          linear-gradient(145deg, #cfd6dd, #5b646e 30%, #9aa4ae 55%, #3a414a 80%, #8b949e) border-box;
      box-shadow: 0 6px 0 #1f252c, 0 10px 18px rgba(0,0,0,.6), inset 0 0 18px rgba(0,0,0,.9);
      animation: none;
  }
  .frame-metal .hud{
      display: block;
      position: absolute;
      inset: 3px;
      pointer-events: none;
      background:
          radial-gradient(circle, #d7dde3 0 2px, #4b535c 3px, transparent 4px) left top / 9px 9px,
          radial-gradient(circle, #d7dde3 0 2px, #4b535c 3px, transparent 4px) right top / 9px 9px,
          radial-gradient(circle, #d7dde3 0 2px, #4b535c 3px, transparent 4px) left bottom / 9px 9px,
          radial-gradient(circle, #d7dde3 0 2px, #4b535c 3px, transparent 4px) right bottom / 9px 9px;
      background-repeat: no-repeat;
  }
  .frame-metal .hud::after{
      content: "";
      position: absolute;
      top: 1px;
      right: 14px;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--team-accent, #0ff);
      box-shadow: 0 0 8px 2px var(--team-accent, #0ff);
      animation: flicker 1s steps(2) infinite;
      animation-delay: var(--frame-delay, 0s);
  }
  .frame-metal .monitor.offline .hud{ display: none; }

  /* ---------- 扉：宇宙船ハッチ ---------- */
  .door-hatch .panel{
      background: linear-gradient(90deg, #4a545f, #8a96a3 45%, #58626d);
      border: 2px solid #c3ccd6;
      box-shadow: inset 0 0 18px rgba(0,0,0,.55);
  }
  .door-hatch .panel::before{ /* 黄色と黒のしま */
      content: "";
      position: absolute;
      left: 0; right: 0; bottom: 8px;
      height: 16px;
      background: repeating-linear-gradient(45deg, #facc15 0 8px, #111 8px 16px);
  }
  .door-hatch .panel::after{ /* ランプ */
      content: "";
      position: absolute;
      top: 10px; left: 50%;
      width: 34px; height: 7px;
      margin-left: -17px;
      border-radius: 4px;
      background: var(--team-accent, #0ff);
      box-shadow: 0 0 10px var(--team-accent, #0ff);
      animation: flicker 1.5s infinite;
  }

  /* ---------- 扉：エネルギー（光の幕） ---------- */
  .door-energy .panel{
      background:
          repeating-linear-gradient(0deg, transparent 0 10px, color-mix(in srgb, var(--team-accent, #0ff) 55%, transparent) 10px 12px),
          linear-gradient(color-mix(in srgb, var(--team-accent, #0ff) 45%, #021018), #021018);
      border: 1px solid var(--team-accent, #0ff);
      box-shadow: 0 0 20px var(--team-accent, #0ff), inset 0 0 24px var(--team-accent, #0ff);
      animation: energy-flow 1.2s linear infinite;
  }
  @keyframes energy-flow {
      to { background-position: 0 48px, 0 0; }
  }

  /* ---------- 扉：丸い金庫 ---------- */
  .door-vault .panel{
      width: auto;
      aspect-ratio: 1 / 2;
      overflow: hidden;
      background: radial-gradient(circle at 100% 50%, #e5c46b 0 12%, #6b5320 13% 16%, #8d9199 17% 46%, #c9ced6 47% 52%, #4d525a 53% 66%, #9ea4ad 67%);
      border: 3px solid #d6dae0;
      border-radius: 999px 0 0 999px;
      box-shadow: 0 0 18px rgba(0,0,0,.6);
  }
  .door-vault .door-right{
      background: radial-gradient(circle at 0% 50%, #e5c46b 0 12%, #6b5320 13% 16%, #8d9199 17% 46%, #c9ced6 47% 52%, #4d525a 53% 66%, #9ea4ad 67%);
      border-radius: 0 999px 999px 0;
  }

  /* ---------- 扉：木のとびら ---------- */
  .door-wood .panel{
      background: repeating-linear-gradient(90deg, #6b3f1f 0 2px, #8a5530 2px 20px, #7a4a28 20px 30px);
      border: 4px solid #4a2b14;
      border-radius: 999px 0 0 0;
      box-shadow: inset 0 0 16px rgba(0,0,0,.5);
  }
  .door-wood .door-right{ border-radius: 0 999px 0 0; }
  .door-wood .panel::after{ /* とって */
      content: "";
      position: absolute;
      top: 55%;
      right: 9px;
      width: 11px; height: 11px;
      border-radius: 50%;
      background: #e5c46b;
      box-shadow: 0 0 6px #e5c46b;
  }
  .door-wood .door-right::after{ right: auto; left: 9px; }
  .door-wood .door-line{ display: none; }

  /* ■地球：控えめに跳ねる（枠の上にぶつからない高さ） */
  .globe-bounce{ animation: globe-bounce 1.6s ease-in-out infinite; }
  @keyframes globe-bounce {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-10px); }
  }
  @media (prefers-reduced-motion: reduce){
      .monitor-room .monitor:not(.offline), .monitor-room .monitor:not(.offline)::after, .monitor-room .hud, .monitor-room .hud::before, .monitor-room .hud::after, .monitor-room .panel, .monitor-room .panel::after, .monitor-room .title-text, .monitor-room .title-text::after, .globe-bounce{ animation: none; }
      .monitor-room .monitor:not(.offline)::after, .monitor-room .hud::after{ display: none; }
  }

  .monitor.offline {
      position: relative;
      overflow: hidden;
      background: #050505;
      border: 2px solid #444;
      color: #666;
  }

  .monitor.offline::before {
      content: "";
      position: absolute;
      inset: 0;
      background:
          linear-gradient(
              135deg,
              transparent 46%,
              rgba(255,255,255,.25) 47%,
              transparent 48%
          ),
          linear-gradient(
              40deg,
              transparent 70%,
              rgba(255,255,255,.15) 71%,
              transparent 72%
          );
      pointer-events: none;
  }

  .monitor.offline::after {
      content: "NO SIGNAL";
      position: absolute;
      bottom: 0 !important;
      top: unset !important;
      height: 30%;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: monospace;
      color: #ff4444;
      letter-spacing: 2px;
      animation: flicker 1.5s infinite;
  }

  @keyframes flicker {
      0%,100% { opacity: 1; }
      50% { opacity: .4; }
  }

  /* ■スマホ幅：上部モニター群が横に収まりきらず見切れていたので2列に折り返す
       1段目＝地球・ようこそ（チーム情報）、2段目＝洞窟探検・すみかにもどそう、の順に並べ替える */
  @media (max-width: 640px){
      .top-monitors-row{
          gap:12px 10px;
          padding:0 16px; /* 画面の端いっぱいにならないように、左右をあける */
      }
      .monitor{
          width:calc(50% - 6px);
          min-width:0;
          font-size:clamp(11px,3.2vw,16px);
      }
      .monitor-globe{ order:1; }
      .monitor-team{ order:2; }
      .monitor-cave{ order:3; }
      .monitor-wild{ order:4; }
      /* ■ドアを低くして、下のアイコン（ずかん・かんばん）が画面の下端に追いやられないようにする */
  }

  /* ■ドアを低くして、下のアイコン（ずかん・かんばん）が画面の下端に追いやられないようにする（PCもスマホも） */
  .room-main-door{ height:10rem; margin-top:1.25rem; margin-bottom:1.25rem; }
  @media (max-width: 640px){ .room-main-door{ height:9rem; } }

  /* 生き物スキャンは、PC もスマホも、アイコンの列から入る（上段のモニターには出さない） */
  .room-icon-scan-wrap{ display:flex; }

  .room-icon-row{
      position:relative;
      z-index:30;
      display:flex;
      justify-content:center;
      gap:40px;
      margin:0 auto 16px;
  }
  /* ■スマホ：4つが1列に収まるように、すきまをつめる */
  @media (max-width: 640px){
      .room-icon-row{ gap:clamp(8px, 3vw, 16px); }
  }

  .demo-badge{
      margin-left:.4em;
      padding:0 .4em;
      border:2px solid #fbbf24;
      border-radius:.4em;
      color:#fbbf24;
      font-size:.6em;
      vertical-align:middle;
      white-space:nowrap;
  }

  /* ■上のモニターは、それぞれ少しずつ色を変える（チームの色を元に、ほかの色を混ぜる）。
     color-mix に対応していないブラウザでは、これまで通りチームの色のまま */
  .monitor-team{ --team-accent: var(--room-accent, #0ff); }
  .monitor-globe{ --team-accent: color-mix(in srgb, var(--room-accent, #0ff) 55%, #4aa3ff); }
  .monitor-cave{ --team-accent: color-mix(in srgb, var(--room-accent, #0ff) 55%, #ffb347); }
  .monitor-wild{ --team-accent: color-mix(in srgb, var(--room-accent, #0ff) 55%, #5ee08a); }


  /* =========================
     3D Floor
     ========================= */
  .room-floor-3d {
      position: absolute;
      left: 50%;
      bottom: -60px;
      width: 1400px;
      height: 750px; /* 実際の高さは、机の位置から決めて上書きする（floorH） */
      /* 遠近感 */
      transform:
          translateX(-50%)
          perspective(700px)
          rotateX(60deg);
      transform-origin: center bottom;
      /* 奥から手前に向かう床 */
      background:
          linear-gradient(
              to bottom,
              var(--team-floor-top, #263b43) 0%,
              color-mix(in srgb, var(--team-floor-top, #263b43) 55%, var(--team-floor-bottom, #050b0e)) 35%,
              color-mix(in srgb, var(--team-floor-top, #263b43) 20%, var(--team-floor-bottom, #050b0e)) 70%,
              var(--team-floor-bottom, #050b0e) 100%
          );
      /* 床のグリッド */
      background-image:
          linear-gradient(
              var(--team-floor-grid, rgba(0,255,255,0.16)) 2px,
              transparent 2px
          ),
          linear-gradient(
              90deg,
              var(--team-floor-grid, rgba(0,255,255,0.16)) 2px,
              transparent 2px
          );
      background-size:
          70px 70px,
          70px 70px;
      border: 3px solid var(--team-accent, #00ffff);
      box-shadow:
          0 0 30px var(--team-accent, #00ffff),
          inset 0 0 100px rgba(0,0,0,0.85);
      z-index: 0;
      pointer-events: none;
  }
  /* =========================
     ■3D Console Area
     ========================= */
  .console-area {
      position: relative;
      z-index: 20;
      width: 520px;
      max-width: 100%;
      margin: 20px auto 0;
      display: flex;
      justify-content: center; /* 机は1つだけなので、まん中に */
      align-items: flex-end;
      perspective: 800px;
  }
    /* 机本体 */
  .desk-3d {
      position: relative;
      width: 210px;
      height: 120px;
      transform:
          rotateX(12deg)
          rotateY(0deg);
      transform-style: preserve-3d;
  }
    /* 天板 */
  .desk-top {
      position: absolute;
      left: 0;
      top: 0;
      width: 210px;
      height: 65px;
      background:
          linear-gradient(
              135deg,
              #465b66,
              #1b2930
          );
      border: 2px solid var(--team-accent, #00ffff);
      box-shadow:
          0 0 15px var(--team-accent, #00ffff),
          inset 0 0 20px rgba(0,0,0,0.6);
      transform:
          translateZ(25px)
          rotateX(30deg);
      display: flex;
      align-items: center;
      justify-content: center;
  }
    /* 机の前面 */
  .desk-front {
      position: absolute;
      left: 0;
      top: 50px;
      width: 210px;
      height: 55px;
      background:
          linear-gradient(
              to bottom,
              #263941,
              #0c151a
          );
      border-left: 2px solid var(--team-accent, #00ffff);
      border-right: 2px solid var(--team-accent, #00ffff);
      border-bottom: 2px solid var(--team-accent, #00ffff);
      box-shadow:
          inset 0 0 25px rgba(0,0,0,0.7);
  }
    /* 机の側面 */
  .desk-side {
      position: absolute;
      right: -18px;
      top: 12px;
      width: 18px;
      height: 105px;
      background: #101c21;
      border-right: 2px solid var(--team-accent, #00ffff);
      transform:
          skewY(-35deg);
      box-shadow:
          0 0 10px rgba(0,255,255,0.3);
  }
    /* モニター文字 */
  .desk-monitor {
      color: var(--team-accent, #00ffff);
      font-size: 16px;
      font-weight: bold;
      text-shadow:
          0 0 5px var(--team-accent, #00ffff),
          0 0 12px var(--team-accent, #00ffff);
      text-align: center;
  }
  .monitor-room {
    perspective: 700px;
    perspective-origin: 50% 40%;
    /* ■画面にぴったり固定する。スマホは 100vh がアドレスバーの分だけ大きく、ページごと縦にスクロールできてしまうため */
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    overscroll-behavior: none;
  }
  /* ■背の低いスマホでも、縦にスクロールしなくて済むよう、すきまをつめる */
  @media (max-height: 760px){
      .room-main-door{ height:7.5rem; margin-top:.75rem; margin-bottom:.75rem; }
      .room-icon-row{ margin-bottom:8px; }
      .console-area{ margin-top:8px; }
  }
  @media (max-height: 700px){
      .room-main-door{ height:6rem; margin-top:.5rem; margin-bottom:.5rem; }
  }
</style>