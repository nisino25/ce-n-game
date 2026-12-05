// ■画像ファイルの一覧（大きさ付き）を作る。管理画面「画像のサイズ一覧」が読む src/data/imageList.json を書き出す
//   使い方：node scripts/gen-image-list.js （画像を足したり差し替えたあとに、もう一度動かす）
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const EXT = /\.(png|jpe?g|gif|webp|svg|ico|avif)$/i;
const TEXT_EXT = /\.(vue|js|css|html|json|webmanifest)$/i;

function walk(dir, test, out = []) {
    if (!fs.existsSync(dir)) return out;
    for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) {
            if (name === "node_modules" || name === "data") continue;
            walk(full, test, out);
        } else if (test.test(name)) {
            out.push(full);
        }
    }
    return out;
}

// ファイル名が、プログラムの中に出てくるかの簡易判定用
let corpus = "";
["src", "public", "netlify"].forEach(dir => {
    walk(path.join(ROOT, dir), TEXT_EXT).forEach(file => {
        corpus += fs.readFileSync(file, "utf8");
    });
});

const files = [...walk(path.join(ROOT, "public"), EXT), ...walk(path.join(ROOT, "src"), EXT)].map(file => {
    const rel = path.relative(ROOT, file).split(path.sep).join("/");
    const base = path.basename(file);
    let used = "yes";
    if (!corpus.includes(base)) {
        used = rel.includes("multiavatar") ? "lib" : rel.startsWith("public/img/icons/") ? "pwa" : /^SDGs\d+\.png$/.test(base) ? "pattern" : "no";
    }
    return { path: rel, bytes: fs.statSync(file).size, used };
});
files.sort((a, b) => b.bytes - a.bytes);

const outDir = path.join(ROOT, "src", "data");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "imageList.json"), JSON.stringify({ generatedAt: new Date().toISOString(), files }, null, 1));
console.log(`${files.length}枚を書き出しました`);
