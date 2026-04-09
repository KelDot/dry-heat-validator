import express from "express";
import cors from "cors";

const app = express();
app.use(express.json());

/**
 * Set this to the exact frontend origins you want to allow.
 * Example:
 * ALLOWED_ORIGINS=http://localhost:3000,https://yourdomain.com
 *
 * For OBS/local file usage, you may prefer "*" during testing, then tighten later.
 */
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "*")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin not allowed by CORS"));
    },
  })
);

const PORT = Number(process.env.PORT || 8787);
const GUMROAD_VERIFY_URL =
  process.env.GUMROAD_VERIFY_URL || "https://api.gumroad.com/v2/licenses/verify";

/**
 * Map your product IDs here.
 * Replace the demo values with your real Gumroad product IDs.
 *
 * Example:
 * PRODUCT_IDS_BLUE=abc123
 * PRODUCT_IDS_RED=def456
 */
const PRODUCT_IDS = {
  blue: process.env.PRODUCT_ID_BLUE || "REPLACE_ME_BLUE",
  red: process.env.PRODUCT_ID_RED || "REPLACE_ME_RED",
  blackout: process.env.PRODUCT_ID_BLACKOUT || "REPLACE_ME_BLACKOUT",
  slate: process.env.PRODUCT_ID_SLATE || "REPLACE_ME_SLATE",
};

function normalizeKey(key) {
  return String(key || "").trim().toUpperCase();
}

function getProductId(productCode) {
  return PRODUCT_IDS[productCode] || null;
}

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/validate-license", async (req, res) => {
  try {
    const { key, productCode } = req.body || {};

    if (!key || !productCode) {
      return res.status(400).json({
        ok: false,
        error: "Missing required fields: key, productCode",
      });
    }

    const productId = getProductId(productCode);

    if (!productId || productId.startsWith("REPLACE_ME_")) {
      return res.status(400).json({
        ok: false,
        error: `Unknown or unconfigured productCode: ${productCode}`,
      });
    }

    const form = new URLSearchParams();
    form.set("product_id", productId);
    form.set("license_key", normalizeKey(key));
    // Important: do not increase usage count on every launch/check
    form.set("increment_uses_count", "false");

    const gumroadRes = await fetch(GUMROAD_VERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });

    const data = await gumroadRes.json().catch(() => ({}));

    if (!gumroadRes.ok || !data?.success) {
      return res.status(401).json({
        ok: false,
        valid: false,
        error: data?.message || "License not valid",
      });
    }

    const purchase = data.purchase || {};

    // Extra protection: reject refunded/chargebacked licenses if present
    if (purchase.refunded || purchase.chargebacked) {
      return res.status(401).json({
        ok: false,
        valid: false,
        error: "License purchase is no longer active",
      });
    }

    return res.json({
      ok: true,
      valid: true,
      productCode,
      email: purchase.email || null,
      orderNumber: purchase.order_number || null,
      purchaseId: purchase.id || null,
      // Return only minimal useful metadata to the frontend
      uses: typeof data.uses === "number" ? data.uses : null,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      error: error?.message || "Unexpected server error",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Gumroad validator listening on http://localhost:${PORT}`);
});
