# Finish Admin Client Details

## User-facing changes
- Connect the existing client details panel to the Admin Users list and search clients by name, referral code, or Bloom ID.
- Show client identity, wallet balances, KYC submissions, account totals, and recent activity in an admin-only view.
- Replace the top-bar initials with the official Bloom logo.
- Verify the existing suspend, ban, restore, zero-balance, and scheduled-deletion actions remain reachable.

## Technical approach
- Check whether the secure details function already exists; add it only if missing, with server-side admin authorization and the least data access needed.
- Keep role checks and sensitive account data behind the existing protected admin/database patterns; do not rely on client-side authorization.
- Reuse existing UI components and tokens, then validate the build and the relevant preview states.
