# Finish Admin Client Details and Role Management

## User-facing changes
- Connect the existing client details panel to the Admin Users list and search clients by name, referral code, or Bloom ID.
- Show client identity, wallet balances, KYC submissions, account totals, and recent activity in an admin-only view.
- Replace the top-bar initials with the official Bloom logo.
- Keep suspend, ban, restore, zero-balance, and scheduled-deletion actions reachable.
- Add an admin-only role manager for appointing logged-in users as admin or super admin, with a protected role hierarchy and audit trail.

## Technical approach
- Check whether the secure details function already exists; add it only if missing, with server-side admin authorization and the least data access needed.
- Keep role assignments in the protected user_roles table; enforce the super-admin grant authority server-side according to the user's answer.
- Reuse existing UI components and tokens, then validate the build and relevant preview states.
