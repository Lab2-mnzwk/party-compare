# 政党比較サイト（第1版）

`../data/` の JSON をビルド時に読み、静的ファイルとして書き出す。

```powershell
cd site
npm install
npm run dev
```

開発サーバは http://localhost:3000 で開く。

書き出しを確認する場合:

```powershell
cd site
npm run build
npx --yes serve out
```
