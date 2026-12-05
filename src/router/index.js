import { createRouter, createWebHistory } from "vue-router";

import LoginPage from "@/views/LoginPage/LoginPage.vue";
import BypassLoginPage from "@/views/LoginPage/BypassLoginPage.vue";
import ScanLogin from "@/views/LoginPage/ScanLogin.vue";

import Intro from "@/views/IntroView/IntroView.vue";
import TeamIntro from "@/views/Team/TeamIntro.vue";
import MonitorRoom from "@/views/MonitorRoom/MonitorRoom.vue";

import DominationGame from "@/views/DominationGame/DominationGame.vue";
import DominationMap from "@/views/DominationGame/DominationMap.vue";

import CaveEntrance from "@/views/CaveAdventure/CaveEntrance.vue";
import CaveGame from "@/views/CaveAdventure/CaveGame.vue";
import CaveEnd from "@/views/CaveAdventure/CaveEnd.vue";

import ErrorView from "@/views/ErrorView/ErrorView.vue";

import ProfileEditor from "@/views/Settings/ProfileEditor.vue";

import ABGame from "@/views/ABGame/ABGame.vue";
import CardLibrary from "@/views/CardLibrary/CardLibrary.vue";
import ABGameProposalB from "@/views/ABGame/ABGameProposalB.vue";

import CreatureScan from "@/views/CreatureScan/CreatureScan.vue";

// import { getSession } from "@/utils/session.js";

import CardAdmin from "@/views/Admin/CardAdmin.vue";
import ABGameAdmin from "@/views/Admin/ABGameAdmin.vue";
import ImageSizeAdmin from "@/views/Admin/ImageSizeAdmin.vue";
import ScanCardApproval from "@/views/Admin/ScanCardApproval.vue";
import CustAdmin from "@/views/Admin/CustAdmin.vue";
import DocsView from "@/views/Docs/DocsView.vue";
import RegionCardSpec from "@/views/DominationGame/RegionCardSpec.vue";
import EcosystemLevels from "@/views/EcosystemLevels/EcosystemLevels.vue";
import ABGameDemo from "@/views/ABGame/ABGameDemo.vue";
import NoticeBoard from "@/views/NoticeBoard/NoticeBoard.vue";
import CommentsAdmin from "@/views/Admin/CommentsAdmin.vue";
import HabitatCompare from "@/views/HabitatCompare/HabitatCompare.vue";
import ResultCompare from "@/views/DominationGame/ResultCompare.vue";
import SoundTest from "@/views/DominationGame/SoundTest.vue";
import EatenCompare from "@/views/DominationGame/EatenCompare.vue";
import { getSession } from "@/utils/session.js";
import DeviceStats from "@/views/Admin/DeviceStats.vue";
import ClothesLab from "@/views/ClothesLab/ClothesLab.vue";
import AvatarButtonLab from "@/views/AvatarButtonLab/AvatarButtonLab.vue";


const routes = [
    {
        path: "/",
        name: "Home",
        component: MonitorRoom
    },
    {
        path: "/monitor-room",
        redirect: "/"
    },

    {
        // ■/loginPage/会員ID の形も使う（ホーム画面の開始URLを、クエリ（?cenId=）無しで会員IDつきにするため）
        path: "/loginPage/:cenId?",
        name: "LoginPage",
        component: LoginPage
    },

    // ■手元の確認用（本番では画面側で Error に飛ばす）。正規のログインと同じ処理を使う
    {
        path: "/bypass-login",
        name: "BypassLogin",
        component: BypassLoginPage
    },

    {
        path: "/Scanlogin",
        name: "ScanLogin",
        component: ScanLogin
    },

    {
        path: "/intro",
        name: "Intro",
        component: Intro
    },

    {
        path: "/teamIntro",
        name: "TeamIntro",
        component: TeamIntro
    },

    {
        path: "/cave-adventure/cave-entrance",
        name: "CaveEntrance",
        component: CaveEntrance
    },
    {
        path: "/cave-adventure/cave-game",
        name: "CaveGame",
        component: CaveGame
    },
    {
        path: "/cave-adventure/cave-end",
        name: "CaveEnd",
        component: CaveEnd
    },

    {
        path: "/dominationGame",
        name: "DominationGame",
        component: DominationGame
    },

    {
        path: "/dominationMap",
        name: "DominationMap",
        component: DominationMap
    },

    {
        path: "/settings/profile-editor",
        name: "ProfileEditor",
        component: ProfileEditor
    },

    {
        path: "/error",
        name: "Error",
        component: ErrorView
    },

    // ■仮設置：本来は陣取りゲーム(地図)側に組み込む予定
    {
        path: "/ab-game",
        name: "ABGame",
        component: ABGame
    },

    // ■カードライブラリ：登録されている全カードと自分の所持枚数（仮：モニタールームの仮リンクから）
    {
        path: "/card-library",
        name: "CardLibrary",
        component: CardLibrary
    },

    // ■操作感・レイアウトを見直した別案（既存のABGameはそのまま残し、比較用に並行して置いている）
    {
        path: "/ab-game-b",
        name: "ABGameB",
        component: ABGameProposalB
    },

    // ■カード管理画面
    {
        path: "/card-admin",
        name: "CardAdmin",
        component: CardAdmin ,
        meta: { requiresAdmin: true }
    },
    // ■スキャンのカードを、洞窟の宝箱に出すかどうかを決める画面
    {
        path: "/scan-card-approval",
        name: "ScanCardApproval",
        component: ScanCardApproval,
        meta: { requiresAdmin: true }
    },
    // ■ABゲームの問題（文言・写真・SDGsアイコンなど）を直す画面。いまある問題だけ
    {
        path: "/ab-game-admin",
        name: "ABGameAdmin",
        component: ABGameAdmin,
        // ■モニタールームの「仮リンク」（管理者だけに出る）から開けるよう、会員の isAdmin でも通す
        meta: { requiresAdmin: true, allowAdminFlag: true }
    },
    // ■システム内の画像を、大きい順に並べる画面（見るだけ）
    {
        path: "/image-size-admin",
        name: "ImageSizeAdmin",
        component: ImageSizeAdmin,
        meta: { requiresAdmin: true, allowAdminFlag: true }
    },
    // ■会員管理画面
    { 
        path: "/cust-admin", 
        name: "CustAdmin", 
        component: CustAdmin ,
        meta: { requiresAdmin: true }
    },
    
    // ■かんばん：これからのアップデートのお知らせと、みんなの声（コメント）を送る場所
    {
        path: "/notice-board",
        name: "NoticeBoard",
        component: NoticeBoard
    },

    // ■みんなの声を読む画面（管理者用の仮画面。モニタールームの仮リンクから）
    {
        path: "/comments-admin",
        name: "CommentsAdmin",
        component: CommentsAdmin
    },

    // ■どんな端末で使われているかの集計（管理者用の仮画面。モニタールームの仮リンクから）
    {
        path: "/device-stats",
        name: "DeviceStats",
        component: DeviceStats
    },

    // ■試作：すみか（海・町・森）で盤面がどう変わるかの比較ページ（比較が終わったら削除する）
    {
        path: "/habitat-compare",
        name: "HabitatCompare",
        component: HabitatCompare
    },

    // ■試作：ゲーム終了時の画面（じんち・生態系ピラミッド）を、いくつものゲームで見くらべる（開発用）
    {
        path: "/result-compare",
        name: "ResultCompare",
        component: ResultCompare
    },

    // ■試作：食べられたカードの見せ方くらべ（開発用）
    {
        path: "/eaten-compare",
        name: "EatenCompare",
        component: EatenCompare
    },

    // ■試作：効果音の聞きくらべ（フリー素材から、場面ごとにえらぶ。開発用）
    {
        path: "/sound-test",
        name: "SoundTest",
        component: SoundTest
    },

    // ■ドキュメント一覧（docs/ のmdを表示。モニタールームの仮リンクから）
    {
        path: "/docs",
        name: "Docs",
        component: DocsView
    },
    // ■陣取りゲームの地域のカード（どの街で、どのカードが手札に出るかの仕様。モニタールームの仮リンクから）
    {
        path: "/region-card-spec",
        name: "RegionCardSpec",
        component: RegionCardSpec
    },
    // ■生態系レベルのページ（レベルの意味と、カードのレベルを変える）。モニタールームの仮リンクから
    {
        path: "/ecosystem-levels",
        name: "EcosystemLevels",
        component: EcosystemLevels
    },
    // ■ABゲームのデモ（平塚・釧路の全問題）。モニタールームの仮リンクから
    {
        path: "/ab-game-demo",
        name: "ABGameDemo",
        component: ABGameDemo
    },

    // ■ふくのラボ：ふく0〜47ごとに番号（id）と組み合わせを確認して、直す所を伝えるための画面（開発用）
    {
        path: "/clothes-lab",
        name: "ClothesLab",
        component: ClothesLab
    },

    // ■鉛筆ボタンの置き場所を比べる画面（開発用）
    {
        path: "/avatar-button-lab",
        name: "AvatarButtonLab",
        component: AvatarButtonLab
    },

    {
        path: "/creature-scan",
        name: "CreatureScan",
        component: CreatureScan
    }
];


const router = createRouter({
    history: createWebHistory(),
    routes
});


// router.beforeEach((to) => {
//     // login or intro should be all user free
//     if (to.name === "LoginPage" ||
//         to.name === "Intro" ||
//         to.name === "TeamIntro") {
//         return true;
//     }

//     const loginCenId = localStorage.getItem("loginCenId");

//     if (!loginCenId) {
//         return {
//             name: "LoginPage"
//         };
//     }

//     return true;
// });


    // ■LoginPageはPWAの起動先やce-n.org側のリンクから何度でも訪れる想定のため、
    // ログイン済みでもErrorにはせず、そのままHomeへ通す（再度findMeを叩き直す必要は無い）
    //  if (to.name === "LoginPage") {
    //     if (loginCenId) {
    //         return { name: "Home" };
    //     }
    //     return true;
    // }

    // ■Introは新規登録フローなので、ログイン済みでの再訪はErrorへ（誤って登録し直すのを防ぐ）
    // const publicRoutes = ["Intro"];

    // if (publicRoutes.includes(to.name)) {
    //     if (loginCenId) {
    //         return { name: "Error" };
    //     }
    //     return true;
    // }

    // if (!loginCenId) {
    //     return { name: "LoginPage" };
    // }

    // return true;
// });
// 管理者として許可するcenId
const ADMIN_KANRI_IDS = ["101010","101023","124015"];

// Admin専用画面のアクセス制御
router.beforeEach((to) => {
  console.log("遷移先:", to.fullPath);
  console.log("ルート名:", to.name);
  console.log("URLのkanriId:", to.query.kanriId);
  // 管理者専用画面以外は通常どおり
  if (!to.matched.some(
    record => record.meta.requiresAdmin
  )) {
    return true;
  }
  // 会員情報の isAdmin が true の管理者は、kanriId なしでも通す（allowAdminFlag を付けた画面だけ）
  if (to.matched.some(record => record.meta.allowAdminFlag)) {
    try {
      if (JSON.parse(getSession("playerData"))?.isAdmin === true) return true;
    } catch (error) {
      // 会員情報が読めないときは、そのまま kanriId の確認へ
    }
  }
  // URLのkanriIdを取得
  const kanriId = String(to.query.kanriId || "");
  // 登録された管理者IDと一致する場合だけ許可
  if (ADMIN_KANRI_IDS.includes(kanriId)) {
    console.log("管理者IDを確認。管理画面へ進みます");
    return true;
  }
  // 管理者IDがない、または一致しない場合は拒否
  console.log("管理者IDが不正です");
  return {
    name: "Error",
    replace: true
  };
});

export default router;