# Kindle向け リフローEPUB3 テンプレート

このフォルダは、画像中心の解説書（手順番号・ヒント付き）をKindle向けEPUB3として作る最小テンプレートです。

- 本文: `OEBPS/index.xhtml`
- スタイル: `OEBPS/styles/book.css`
- 目次: `OEBPS/nav.xhtml`
- OPF: `OEBPS/content.opf`
- 画像: `OEBPS/images/sample-01.svg`（差し替え推奨）
- EPUB必須: `META-INF/container.xml` と `mimetype`

## ブラウザで編集（画像挿入・複数ページ対応）
- `authoring/editor.html` をブラウザで開くと、
  - 画像のアップロード（プレビュー上でクリックして番号マーカー追加）
  - ページの追加・複製・削除
  - ヒント／キーワード入力
  - 生成物（`index.xhtml`/`nav.xhtml`/`content.opf`/`book.css`）のダウンロード
  - 画像ファイルの個別ダウンロード
  が行えます。
- ダウンロードしたファイルは次の構成に配置してください。
  - `OEBPS/index.xhtml`
  - `OEBPS/nav.xhtml`
  - `OEBPS/content.opf`
  - `OEBPS/styles/book.css`
  - `OEBPS/images/（各画像）`

## 使い方
1. 画像を `OEBPS/images/` に追加し、`index.xhtml` の `src` を差し替えます。
2. 画像上の番号位置は `style="--x:%, --y:%"`（左上基準の%指定）で調整します。
3. レッスンを増やす場合は `<section class="lesson pagebreak" id="lesson-XX">…</section>` を複製。
4. 目次は `OEBPS/nav.xhtml` にアンカーを追加してください。

## EPUBの作り方（Zipで手動パッケージ）
以下はmacOS標準の `zip` を使用した例です。

```sh
cd "$(dirname "$0")"
# 1) mimetype を先頭に無圧縮で格納
zip -X0 book.epub mimetype
# 2) 残りを通常圧縮で追加
zip -Xr9D book.epub META-INF OEBPS
```

作成した `book.epub` は Kindle Previewer で確認後、KDPにアップロードできます。

## 注意
- 画像は横幅1080〜1600px程度が目安。JPEG/PNG推奨（サンプルはテキスト生成のためSVG）。
- ページ区切りは `.pagebreak` を章セクションに付与。
- 複雑な2カラムは避け、サイドバー（ヒント/キーワード）はブロックとして表示。
