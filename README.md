# Branded Apple Pay（Apple Pay on BCDC）サンプル

PayPal JS SDK v6 の `createBasicApplePayOneTimePaymentSession` を使ったテストサイト。
社内 HLD（Draft）と実際の SDK の挙動をもとに作成しており、未公開機能のため API は変わる可能性あり。

## Render へのデプロイ
1. このフォルダを GitHub リポジトリに push（`.env` は .gitignore 済み）
2. Render > New > Web Service > リポジトリを選択
   - Build Command: `npm install`
   - Start Command: `npm start`
3. Environment に以下を設定
   - `PAYPAL_CLIENT_ID`
   - `PAYPAL_CLIENT_SECRET`
   - `PAYPAL_ENV` = `sandbox`
4. 発行された `https://xxxx.onrender.com` を Safari（iPhone / Mac）で開く

`render.yaml` があるので Blueprint からも作成可能。

## ローカル起動
```bash
cp .env.example .env   # Client ID / Secret を記入
npm install
npm start
```
※ Apple Pay は HTTPS 必須のため、ローカルでは canMakePayments が失敗する

## フロー
1. `/api/client-token` … v6 用 client token（`response_type=client_token&intent=sdk_init`）
2. `createInstance({ components: ["applepay-payments"] })`
3. `createBasicApplePayOneTimePaymentSession({ onApprove, onCancel, onError, onComplete })`
4. Checkout クリック → `session.start({ presentationMode: "auto" }, 注文作成Promise)`
5. PayPal ホストページで Apple Pay 認証 → `onApprove` で `/api/orders/:id/capture`

## 前提・制約
- Apple Pay ドメイン登録は不要の想定（PayPal が MoR としてマーチャント検証）
- intent=CAPTURE のみ、定期決済非対応
- Sandbox で決済まで通すには Apple Sandbox テスターアカウント + テストカードが必要
- エラー時はサーバーログの `paypal-debug-id` を確認
