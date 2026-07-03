
# Bloom → Pure Crypto Wallet Rewrite

Turn Bloom into a functional exchange-style wallet. Remove investment/premium noise, ship the four specific fixes, and layer in real functionality on top of a new dark neon-green shell (with a light-luxury toggle).

## 1. Removals (delete code + nav + routes + DB references)

- Earn / staking (page, admin plans, DB rows kept but hidden)
- Investments, Investment Plans, Launchpad
- Premium system: `PremiumGate`, `is_premium` gating, Premium Plans admin, Premium Purchases page
- Referrals dashboard (keep DB for later, remove from nav)

Premium DB columns stay (non-breaking) but no UI reads them anymore.

## 2. New wallet feature surface

| Area | What ships |
|---|---|
| **Portfolio** | Total equity, 24h/7d/30d PnL, cost-basis per asset, allocation donut, live sparkline |
| **Assets list** | All supported coins, live prices, balance, USD value, 24h change, quick Send/Receive/Swap/Trade actions per row |
| **Send** | Pick asset → address (validated per chain) or scan QR → amount w/ Max → network fee preview → confirm. Creates a `withdrawals` row (admin-approved). |
| **Receive** | Pick asset & network → generated address + real QR code + copy + share |
| **Address Book** | Save/label/delete addresses per asset, one-tap reuse in Send |
| **Swap** | Instant asset↔asset with live rate, slippage, fee — no gating |
| **Spot Trade** | Market + Limit orders on live pairs, order book UI, open/filled orders tab, cancel |
| **Deposits** | Existing flow, polished; admin approval still required |
| **Activity** | Unified feed: deposits, withdrawals, swaps, trades, transfers, filterable by type/asset/date, CSV export |
| **Bloom Transfers** | Keep P2P by Bloom ID, faster confirm sheet |
| **Alerts** | Price alerts (already exists) polished + push via notifications |
| **Watchlist** | Star coins, sort/filter Markets by watchlist |
| **Security** | 2FA toggle, session list, withdrawal whitelist |

## 3. Admin control expansion

- **Resend welcome notification** — one-click per user in Admin Users
- **Transfer approval detail drawer** — shows sender + recipient full names, both Bloom IDs, both current balances, note, admin note, IP/timestamp, "Approve & credit" atomically via existing `process_internal_transfer` trigger (already atomic; verify + tighten with row lock)
- **Grant Premium button removed** (Premium gone) — replaced with "Freeze / Unfreeze account" and "Force logout" per user
- **Balance adjust** with reason (already exists, add mandatory reason + audit)
- **Withdrawal approvals** — bulk approve, per-request detail view with destination address risk score, txhash entry
- **Deposit editor** — existing, keep
- **Announcements** — existing edit/delete, add scheduled send
- **Address blacklist** — global list of banned withdrawal addresses
- **Fee config** — swap fee %, withdrawal fee per asset, min/max withdrawal
- **Asset toggle** — enable/disable coins app-wide from admin
- **Live chat** — existing, polish unread badges
- **Audit log** — existing `ncf_action_logs` viewer, add filters by admin + action + date

## 4. Server-side enforcement (edge functions)

Replace client-only gates with real checks:

- `execute-swap` — verify KYC, asset enabled, sufficient balance, admin-set fee. Returns `403 { error: "kyc_required" }` etc.
- `execute-order` — same for trade
- `submit-withdrawal` (new) — validates address, checks blacklist, min/max, KYC, creates pending row
- `resend-welcome` (new) — admin-only, re-sends welcome notification
- All admin-only functions check `has_role(auth.uid(), 'admin')` before running

## 5. Design system

Primary: **Neon Wallet Dark** (matches uploaded crypto-cove refs)
- Background `#0A0F0A`, surface `#131A13`, elevated `#1B241B`
- Accent lime `#B6FF3C`, accent glow `#D4FF6A`
- Text `#E8F5D8` / muted `#8FA382`
- Font: **Space Grotesk** display, **Manrope** body

Secondary (toggleable): existing Bloom Emerald/Cream light-luxury.

Both themes via CSS variables in `index.css` + `next-themes`-style toggle in Topbar. All existing components refactored to use semantic tokens (no hardcoded colors).

## 6. Rollout order

1. **Migration** — new tables (`address_book`, `address_blacklist`, `fee_config`), remove premium constraints, add welcome resend function
2. **Edge functions** — swap/trade/withdraw hardening + `resend-welcome` + `submit-withdrawal`
3. **Design tokens** — rewrite `index.css` + `tailwind.config.ts` for dual theme, install fonts
4. **Shell** — new `AppShell`, `Sidebar`, `Topbar`, `MobileNav`, theme toggle
5. **Remove premium/earn/investments** — delete files, prune routes, prune nav
6. **Wallet pages** — Portfolio, Assets, Send (with QR scan + validation), Receive (real QR), Address Book, Activity, polished Swap/Trade/Deposits/Withdrawals
7. **Admin** — transfer detail drawer, resend welcome, blacklist, fee config, asset toggle, bulk withdrawals, audit filters
8. **Verify** — Playwright smoke: login → send flow → swap → admin approve → resend welcome

## Technical notes

- QR generation: `qrcode.react`; QR scanning: `@zxing/browser`
- Address validation per chain: lightweight regex + checksum for BTC/ETH/TRON (no heavy libs)
- Order book: subscribe to `orders` realtime channel, keep client rendering cheap
- Atomicity for transfers: wrap in `SELECT ... FOR UPDATE` inside trigger (already partially there — I'll confirm and tighten)
- Realtime enabled on: `wallet_balances`, `withdrawals`, `deposits`, `orders`, `notifications`, `internal_transfers`, `chat_messages`
- No third-party payment provider needed (crypto-only, admin-approved)

## Out of scope this pass

- On-chain broadcast (still admin manual approval — this is your model)
- Real KYC provider (existing manual review stays)
- Mobile apps
- Fiat on-ramp
- Staking / yield / launchpad (removed)

This is a large rewrite (~30–40 file changes + 2 migrations + 3 edge functions). Approve and I'll ship it in the order above.
