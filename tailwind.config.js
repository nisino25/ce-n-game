// ■Tailwind は、CDN ではなくビルドに組み込む。ここに書いた場所で使っているクラスだけが CSS に入る
module.exports = {
  content: ['./public/index.html', './src/**/*.{vue,js}'],
  theme: { extend: {} },
  plugins: [],
}
