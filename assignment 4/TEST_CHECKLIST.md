# Daymark — Manual Verification Checklist

Use this checklist to verify the app against the requirements contract after `npm run dev` and opening the Vite URL (normally `http://localhost:5173`). Tick each box as you go.

- [ ] **1. Empty state** — With a fresh database, the list panel says **“A fresh page.”** and all counters read `00`.
- [ ] **2. Create three tasks** — Add *Draft the Web Design report*, *Book a dentist appointment* and *Buy oat milk and coffee*. Three rows appear, newest first; every row reads **Active**; counters read `All 03 / Active 03 / Completed 00`.
- [ ] **3. Rename a task** — Click the pencil on *Draft the Web Design report*. The inline editor opens with **Save** / **Cancel**. Change it to *Polish the Web Design report* and press Enter (or click **Save**). The row shows the new title; Escape would cancel instead.
- [ ] **4. Complete a task** — Click the circle on *Book a dentist appointment*. It fills with a tick, the title is struck through, its label becomes **Completed**, counters read `03 / 02 / 01`, and the ring shows `33%`.
- [ ] **5. Check all three filters** — Click **Active**: only the two active tasks are shown. Click **Completed**: only *Book a dentist appointment* is shown. Click **All**: all three are shown. The page never reloads and the counters stay `03 / 02 / 01`.
- [ ] **6. Reactivate and complete again** — On **All**, click *Book a dentist appointment* once: it returns to **Active** and counters read `03 / 03 / 00`. Click it again: it is **Completed** once more and counters read `03 / 02 / 01`.
- [ ] **7. Delete a task** — Click the trash icon on *Buy oat milk and coffee*. It disappears once the server confirms the delete; two tasks remain; counters read `All 02 / Active 01 / Completed 01`; the ring shows `50%`.
- [ ] **8. Refresh the browser** — Press F5. The same two tasks remain with the same titles and completion states, and the deleted task is still gone.
- [ ] **9. Restart the server** — Stop the API (and Vite), run `npm run dev` again, then refresh. The two tasks, their states and the deletion are exactly as before.
- [ ] **10. Blank title** — Type a few spaces in the composer and submit. The message **“A task needs a title. Nothing was changed.”** appears under the input; the list and counters do not change. Clear the input. (Optional: open a rename editor, enter spaces, click **Save** — the same message appears, the editor stays open, and the saved title is unchanged; press Escape to leave.)
- [ ] **11. Failed save keeps the saved state** — With the page still open, stop Express (leave Vite running). Click **Rename** on *Polish the Web Design report*, type *Send the report to the printer* and click **Save**. A banner appears saying **“That change was not saved”**, explaining that the server could not be reached and that the last saved title is still shown. The row still reads *Polish the Web Design report*; counters and ring are unchanged.
- [ ] **12. Recovery after restart** — Start Express again. Click **Rename** on *Polish the Web Design report*, enter *Finalise the Web Design report* and **Save**. The banner clears and the new title is displayed and saved (refresh to confirm).

## Optional automated checks

```bash
npm test          # 12 API integration tests: all should pass
npm run build     # production build succeeds
npm start         # open http://localhost:3000: API + built SPA from one server
```

## API sanity check (server running)

```bash
curl -i -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" -d "{\"title\":\"   \"}"
# Expect 400 and {"error":"Title cannot be blank."}
```

The recorded browser run and its 18 checkpoints are in [`verification-log.txt`](verification-log.txt).
