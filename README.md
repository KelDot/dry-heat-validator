# Gumroad License Validator

This is a small backend validator for your spinner products.

## What it does
Your frontend sends:
- `key`
- `productCode` (example: `blue`, `red`, `blackout`, `slate`)

This backend sends the request to Gumroad's license verification endpoint, then returns a small yes/no response.

## Why this matters
This keeps Gumroad verification on the server side and gives you one central validator for all your current and future wheel products.

## Endpoints

### `GET /health`
Simple health check.

### `POST /validate-license`
Request body:
```json
{
  "key": "CUSTOMER-LICENSE-KEY",
  "productCode": "blue"
}
```

Success response:
```json
{
  "ok": true,
  "valid": true,
  "productCode": "blue",
  "email": "customer@example.com",
  "orderNumber": 123456,
  "purchaseId": "encrypted_purchase_id",
  "uses": 0
}
```

## Setup

1. Install Node.js 18+
2. Copy `.env.example` values into your deployment environment
3. Replace the product IDs with your real Gumroad product IDs
4. Run:
```bash
npm install
npm run dev
```

## Deploy options
Easy places to deploy later:
- Render
- Railway
- Fly.io
- a tiny VPS
- a serverless function rewrite later if you want

## Next step after this
Once this validator is deployed, each wheel can call:
```text
POST https://your-validator-domain.com/validate-license
```

with:
- the entered license key
- its own `productCode`

Then the wheel unlocks only if the validator says the key is valid.
