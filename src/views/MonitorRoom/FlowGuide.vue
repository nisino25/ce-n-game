<template>
    <!-- ■モニタールームのアイコンの列に置く「あそびかた」。押すと遊びの流れ（カードを集める → 陣取りで遊ぶ）を出す -->
    <div class="flex">
        <RoomIconButton kind="guide" :label="$t('あそびかた', 'Guide')" @click="open = true" />
    </div>

    <Teleport to="body">
        <div v-if="open" class="fixed inset-0 z-[2000] flex items-center justify-center bg-black/70 p-4" @click.self="open = false">
            <div class="max-h-full w-full max-w-sm overflow-y-auto rounded-2xl border-2 border-cyan-300 bg-[#10151c] p-5 text-center text-white shadow-[0_0_24px_rgba(0,255,255,.35)]" role="dialog" aria-modal="true">
                <p class="mb-4 text-2xl font-black text-cyan-300">{{ $t('あそびかた', 'How to play') }}</p>

                <div class="rounded-xl border border-slate-600 p-3 text-left">
                    <p class="text-center text-sm font-bold text-amber-300">① {{ $t('カードを あつめる', 'Collect cards') }}</p>

                    <p class="mt-2 text-base font-bold">⛏ {{ $t('どうくつを たんけんする', 'Explore the cave') }}</p>
                    <p class="text-sm text-slate-300">{{ $t('どうくつで カギを 手に入れて、宝箱を あけると カードが もらえるよ', 'Find keys in the cave and open treasure chests to get cards') }}</p>

                    <p class="mt-2 text-base font-bold">📷 {{ $t('いきものを スキャンする', 'Scan living things') }}</p>
                    <p class="text-sm text-slate-300">{{ $t('みつけた いきものの しゃしんを とると、じぶんの カードに できるよ', 'Take a photo of a creature you find and turn it into your own card') }}</p>
                </div>

                <p class="my-2 text-xl text-cyan-300" aria-hidden="true">▼</p>

                <div class="rounded-xl border border-slate-600 p-3 text-left">
                    <p class="text-center text-sm font-bold text-amber-300">② {{ $t('カードで じんとりゲーム', 'Play the territory game') }}</p>
                    <p class="mt-2 text-sm">🗺 {{ $t('「すみかにもどそう！」を おして、ちずから ばしょを えらぶよ', 'Tap "Back to our hideout!" and pick a place on the map') }}</p>
                    <p class="text-sm text-slate-300">{{ $t('カードが ' + minCards + 'まい あつまると あそべるよ', 'You need ' + minCards + ' cards to play') }}</p>

                    <p class="mt-2 text-sm">{{ $t('チームで じゅんばんに、いきものの すみかに カードを おいて、じんちを ひろげよう', 'Take turns placing cards where each creature lives, and grow your territory') }}</p>

                    <p class="mt-3 text-center text-base font-black text-cyan-300">🏆 {{ $t('先に 40点 とった チームの かち！', 'First team to 40 points wins!') }}</p>
                </div>

                <button type="button" class="mt-4 w-full rounded-lg bg-cyan-400 px-4 py-3 font-black text-slate-900 hover:bg-cyan-300" @click="open = false">
                    {{ $t('わかった！', 'Got it!') }}
                </button>
            </div>
        </div>
    </Teleport>
</template>

<script>
import RoomIconButton from "./RoomIconButton.vue";

export default {
    name: "FlowGuide",

    components: { RoomIconButton },

    props: {
        minCards: { type: Number, required: true }
    },

    data() {
        return { open: false };
    }
};
</script>
