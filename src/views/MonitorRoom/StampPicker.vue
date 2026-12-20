<template>
    <Teleport to="body">
        <div class="fixed inset-0 z-[2000] flex items-center justify-center bg-black/70 p-4" @click.self="$emit('close')">
            <div class="w-full max-w-sm rounded-2xl bg-white p-4 text-slate-800 shadow-xl" role="dialog" aria-modal="true">
                <div class="mb-1 flex items-center justify-between">
                    <p class="text-lg font-black">{{ $t('スタンプを おくる', 'Send a stamp') }}</p>
                    <button type="button" class="px-2 text-xl text-slate-500" :aria-label="$t('とじる', 'Close')" @click="$emit('close')">✕</button>
                </div>
                <p class="mb-3 text-xs text-slate-500">{{ $t('おなじ チームの なかまに 見えるよ', 'Your teammates can see it') }}</p>
                <div class="grid grid-cols-2 gap-2">
                    <button
                        v-for="stamp in stamps"
                        :key="stamp.id"
                        type="button"
                        class="flex flex-col items-center rounded-xl border-2 border-slate-200 py-2 hover:border-cyan-400 active:scale-95 disabled:opacity-40"
                        :disabled="waiting || sending"
                        @click="$emit('send', stamp.id)"
                    >
                        <span class="text-4xl leading-tight">{{ stamp.emoji }}</span>
                        <span class="text-xs font-bold">{{ $t(stamp.ja, stamp.en) }}</span>
                    </button>
                </div>
                <p v-if="error" class="mt-3 text-center text-sm font-bold text-red-600">{{ $t('おくれませんでした。でんぱの いい ところで ためしてね', 'Could not send. Check your connection and try again') }}</p>
                <p v-else-if="waiting" class="mt-3 text-center text-sm text-slate-500">{{ $t('すこし まってから おくってね', 'Wait a moment before sending again') }}</p>
            </div>
        </div>
    </Teleport>
</template>

<script>
import { STAMPS } from "./stamps.js";

export default {
    name: "StampPicker",
    props: {
        waiting: Boolean,
        sending: Boolean,
        error: Boolean
    },
    emits: ["close", "send"],
    data() {
        return { stamps: STAMPS };
    }
};
</script>
