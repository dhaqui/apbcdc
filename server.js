// Branded Apple Pay (Apple Pay on BCDC) sample server - PayPal JS SDK v6
import "dotenv/config";
import express from "express";
import { randomUUID } from "node:crypto";

const { PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PORT = 3000 } = process.env;
const PAYPAL_ENV = process.env.PAYPAL_ENV || "sandbox";
const API_BASE =
  PAYPAL_ENV === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";

if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
  console.error("PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET を .env に設定してください");
  process.exit(1);
}

const app = express();
app.use(express.json());
app.use(express.static("public"));

const basicAuth = () =>
  "Basic " + Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString("base64");

// サーバー間通信用アクセストークン
async function getAccessToken() {
  const res = await fetch(`${API_BASE}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: basicAuth(), "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(data));
  return data.access_token;
}

// ブラウザに渡す client token（v6 SDK 初期化用）
app.get("/api/client-token", async (_req, res) => {
  try {
    const r = await fetch(`${API_BASE}/v1/oauth2/token`, {
      method: "POST",
      headers: { Authorization: basicAuth(), "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials&response_type=client_token&intent=sdk_init",
    });
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json(data);
    res.json({ clientToken: data.access_token, env: PAYPAL_ENV });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 注文作成（Branded Apple Pay は intent=CAPTURE のみ）
app.post("/api/orders", async (req, res) => {
  try {
    const { amount = "100", currencyCode = "JPY" } = req.body || {};
    const token = await getAccessToken();
    const r = await fetch(`${API_BASE}/v2/checkout/orders`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "PayPal-Request-Id": randomUUID(),
      },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [
          {
            description: "Branded Apple Pay Test",
            amount: {
              currency_code: currencyCode,
              value: amount,
              breakdown: { item_total: { currency_code: currencyCode, value: amount } },
            },
          },
        ],
      }),
    });
    const data = await r.json();
    console.log("create order:", r.status, data.id, r.headers.get("paypal-debug-id"));
    res.status(r.status).json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// キャプチャ
app.post("/api/orders/:id/capture", async (req, res) => {
  try {
    const token = await getAccessToken();
    const r = await fetch(`${API_BASE}/v2/checkout/orders/${req.params.id}/capture`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    });
    const data = await r.json();
    console.log("capture:", r.status, data.status, r.headers.get("paypal-debug-id"));
    res.status(r.status).json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(PORT, () =>
  console.log(`http://localhost:${PORT} (${PAYPAL_ENV}) — Apple Pay は HTTPS 必須。ngrok 等で公開してください`)
);
