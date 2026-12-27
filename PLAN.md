# Hostel expense splitter — version 1

Roommates use a mobile-friendly website to share bills and confirm repayments. Refresh data on page load, after actions and on manual refresh. No real-time updates in version 1.

- `client/` uses JavaScript, React, Vite, React Router and Tailwind CSS.
- `server/` uses JavaScript, Node.js, Express, MongoDB and Mongoose.
- Sign in with email and password using bcrypt and JWTs. Use Indian rupees only.

Each checkbox is one approval step. Follow `AGENTS.md` and mark a step complete only after approval.

## Setup

- [x] **1. Protect environment files.** Ignore `node_modules/`, `dist/`, `.env` and `.env.*` in the root `.gitignore`, with `!.env.example` last. Check hypothetical paths at the root and in both app folders without reading or creating environment files.
- [x] **2. Start the server.** Create the Express app in `server/`. Verify that `GET /api/health` returns HTTP 200 and a simple status.
- [x] **3. Connect MongoDB.** Set up Mongoose and a placeholder-only `server/.env.example`. Test a successful connection and a failed connection without exposing credentials.
- [x] **4. Start the client.** Set up Vite, React Router and Tailwind in `client/`. Verify that a phone-sized page can display the server health result and handle an unavailable server.

## Accounts and groups

- [x] **5. Register.** Save a name, unique email and bcrypt password hash. Test valid registration and duplicate emails. Verify the response contains no password or hash.
- [ ] **6. Sign in.** Check the password, issue an expiring JWT in an HTTP-only cookie and protect a current-user endpoint. Test valid login, wrong password, missing or expired token and logout.
- [ ] **7. Build account screens.** Add registration, login, logout and protected routes. Verify that refreshing keeps a valid session and that an expired session returns to login.
- [ ] **8. Create and list groups.** Add group creation and My Groups. Verify that the creator becomes a member and an outsider cannot read the group.
- [ ] **9. Invite roommates.** Let the creator copy a link that expires after 24 hours. Require sign-in to join and preserve the invite through login. Test valid, invalid, expired and repeat joins. A repeat join must not duplicate membership.

## Expenses and balances

- [ ] **10. Test equal splitting.** Convert rupees to integer paise. Divide among unique selected members and assign leftover paise in stable member ID order. Verify ₹100 splits into ₹33.34, ₹33.33 and ₹33.33. Reject empty selections, nonpositive amounts and more than two decimal places.
- [ ] **11. Save expenses.** Let any member submit a description, date, category, payer, amount and participants. The server checks membership, calculates shares and stores each member ID and share in paise on the expense. Test an excluded payer, an outsider and a later join that leaves old shares unchanged.
- [ ] **12. Add expense screens.** Default to all members, allow deselection and preview shares. Save a bill from a phone and verify the expense details and history filters by member, date and category.
- [ ] **13. Edit and delete expenses.** Restrict changes to the creator. Recalculate shares on amount or participant changes. Test an authorized edit, a denied edit and removal of a test expense.
- [ ] **14. Show balances.** Calculate each member’s total paid minus saved shares. Show monthly spending, recent bills, net balances and suggested repayments. Verify balances sum to zero and reflect edits and deletions.

## Repayments and release

- [ ] **15. Record pending payments.** Let a sender report a full or partial payment to another group member. Store it separately from expenses. Verify that a pending payment leaves balances unchanged.
- [ ] **16. Confirm or reject.** Only the receiver can decide a pending payment once. Add confirmed amounts to the sender’s balance and subtract them from the receiver’s. Test rejection, unauthorized confirmation and duplicate requests. Confirming ₹200 against ₹500 owed must leave ₹300.
- [ ] **17. Build repayment screens.** Show pending requests, receiver actions and payment history. Test with two accounts. After refresh, both must see the same result and only confirmed payments may affect balances.
- [ ] **18. Verify the complete flow.** In a test environment, use three accounts on phone-sized screens to join, split ₹100, reject one payment and confirm the correct repayments. Verify zero final balances and denied access for an outsider.
- [ ] **19. Check deployment.** Serve the built client and API from the same origin over HTTPS. Verify login, direct page refresh, invite expiry and repayment confirmation on a staging deployment before any public release.
