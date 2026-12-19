// ■チームの仲間に送れる「絵文字スタンプ」。自由入力はさせない（この一覧だけを送れる）
export const STAMPS = [
    { id: "hello", emoji: "👋", ja: "やあ", en: "Hi" },
    { id: "good", emoji: "👍", ja: "いいね", en: "Nice" },
    { id: "yay", emoji: "🎉", ja: "やったね", en: "Yay" },
    { id: "thanks", emoji: "🙏", ja: "ありがとう", en: "Thanks" },
    { id: "cave", emoji: "⛏️", ja: "どうくつ いこう", en: "To the cave" },
    { id: "scan", emoji: "📷", ja: "スキャンしよう", en: "Let's scan" },
    { id: "game", emoji: "🗺️", ja: "じんとり しよう", en: "Let's play" },
    { id: "wait", emoji: "✋", ja: "ちょっと まって", en: "Wait" }
];

export const STAMP_SHOW_MS = 60 * 1000; // 吹き出しを出しておく時間
export const STAMP_COOLDOWN_MS = 10 * 1000; // 次に送れるまでの時間
