// ■「モニタールームに戻る」ときの、白い光が広がる演出（全画面で共通）
// ルーターに1回だけ付けるので、どの画面の「もどる」でも同じ演出になる。見た目や長さは、ここと ReturnWarp.vue を直す
import { reactive } from "vue";

export const returnWarp = reactive({ phase: "idle" }); // idle → in（広がる）→ out（消える）→ idle

const COVER_MS = 800; // 画面が白くなってから、切りかえるまで
const FADE_MS = 350;  // 切りかえたあと、白が消えるまで

// ログインやはじめての案内から入るときは「戻る」ではないので、出さない
const NOT_A_RETURN = ["LoginPage", "BypassLogin", "ScanLogin", "Intro", "Error"];

let fadeTimer = null;

export function installReturnWarp(router) {
    router.beforeResolve((to, from) => {
        if (to.name !== "Home" || !from.name || from.name === "Home" || NOT_A_RETURN.includes(from.name)) return true;
        clearTimeout(fadeTimer);
        returnWarp.phase = "in";
        return new Promise(resolve => setTimeout(() => resolve(true), COVER_MS));
    });

    const finish = () => {
        if (returnWarp.phase !== "in") return;
        returnWarp.phase = "out";
        fadeTimer = setTimeout(() => { returnWarp.phase = "idle"; }, FADE_MS);
    };
    router.afterEach(finish);
    router.onError(finish);
}
