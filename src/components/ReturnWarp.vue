<template>
    <div class="return-warp" :class="'is-' + warp.phase" aria-hidden="true"></div>
</template>

<script>
import { returnWarp } from "@/utils/returnWarp.js";

export default {
    name: "ReturnWarp",
    data() {
        return { warp: returnWarp };
    }
};
</script>

<style scoped>
.return-warp {
    position: fixed;
    left: 50%;
    top: 50%;
    width: 0;
    height: 0;
    border-radius: 50%;
    background: white;
    transform: translate(-50%, -50%);
    z-index: 10000;
    pointer-events: none;
}

/* 広がる（このあいだは、ほかのボタンを押せない） */
.return-warp.is-in {
    width: 300vmax;
    height: 300vmax;
    pointer-events: auto;
    transition: width 1.2s ease, height 1.2s ease;
}

/* 消える */
.return-warp.is-out {
    width: 300vmax;
    height: 300vmax;
    opacity: 0;
    transition: opacity 0.35s ease;
}
</style>
