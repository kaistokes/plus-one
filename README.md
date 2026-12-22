# +1

A progressive overload tracker for an iPhone, built as an installable web app. It needs no App Store and no Apple developer account. It follows a four-day upper/lower week, shows the weight and reps to beat on every set, and works with no signal in the gym.

## The week

| Day | Plan |
|---|---|
| Monday | Upper A: incline chest press, lat pulldown, high to low row, lateral raise machine, preacher curl, single-arm pushdown |
| Tuesday | Lower A: calf press, leg extension, hack squat, 45° back raise, cable woodchop |
| Wednesday | Rest or cardio |
| Thursday | Upper B: shoulder press, cable lat pullover, dumbbell shrug, pec deck, seated dumbbell curl, single-arm pushdown |
| Friday | Lower B: calf press, hip thrust machine, hip abduction, Romanian deadlift, lying leg curl, 45° side bend |
| Weekend | Rest or cardio |

The home screen opens on today's plan. On a rest day, or once today's plan is logged, it offers the plan after the last one you finished. Swipe the plan names to pick another, or tap a lift to start there. Each lift is a mountain in the painting, taller the more you've gained on it. Plans and the week live in [src/domain/catalogue.ts](src/domain/catalogue.ts).

## Your own plans

A new copy of the app asks you to choose your exercises before anything else. Pick them from the exercise bank, by muscle or by search, and set which days each plan falls on. With no days set, the app offers your plans in order.

To change plans later, tap the gear, then Edit plans and exercises. Weight steps has two settings: 1 kg at a time, which suits any gym, or the preset machine stacks described under [Changing equipment steps](#changing-equipment-steps). Hold the plus or minus button to move the weight quickly.

If you never edit your plans, the four-day week above applies. The bank is in [src/domain/bank.ts](src/domain/bank.ts).

## Share it with a friend

Send them the address below. They install it the same way and don't need a developer account. Their plans and log stay on their own phone, separate from yours.

## How the targets work

Every exercise uses a 5 to 8 rep range (double progression), except the two oblique lifts, the woodchop and side bend, which use 8 to 12 per side. Each set has its own target, and the heaviest set always comes first, when you have the most energy.

1. **First session.** Log what you can lift close to failure. This calibrates everything after it.
2. **Below 8 on a set.** That set gets one more rep next time, at the same weight.
3. **8 on a set.** That set's weight goes up one step. The new rep target is estimated with the Epley formula, for example 40 × 8 becomes 42.5 × 5. A target never goes outside the rep range, so after a big jump on a machine stack it asks for 5 and you build up from what you manage.
4. **Stuck.** Three sessions at the same weights without more total reps drops every set about 10% so you can build back up.

The big button logs the set at the weight and reps shown. If you did something different, change them with the plus and minus buttons first. A set below its target turns amber. To fix a logged set, tap it. The list button at the top right shows every exercise, with a drawing, a swap for when the machine is taken, and a way to finish early.

Each logged set turns more of that lift's mountain from ice to green, and the day moves from dawn to dusk as the workout goes on. When you finish, a red flag marks each lift that beat last time.

## Install on your iPhone

1. Open the app's address in Safari: `https://kaistokes.github.io/plus-one/`.
2. Tap Share, then Add to Home Screen. Leave Open as Web App switched on.

## Lock-screen button

This needs iOS 18 or later.

1. Open the Shortcuts app and tap +.
2. Add the action Open URLs and paste the app's address.
3. Name the shortcut `+1` and save it.
4. Lock the phone, wake the screen, then touch and hold the Lock Screen and tap Customise.
5. Tap Lock Screen, then tap the minus on the torch or camera button.
6. Tap the empty slot, search for Shortcut, choose it, then pick `+1`.

The button opens the app in Safari, not the Home Screen copy. Each copy keeps its own storage, so set up backup in both. Backup keeps them in step.

## Backup to GitHub

Your log lives on your phone. Backup copies it to a private GitHub repo whenever you're online, so it survives iOS clearing website data and can be opened on your PC.

1. Create a private repo called `plus-one-data`. It can be empty.
2. Go to GitHub, Settings, Developer settings, Personal access tokens, Fine-grained tokens, and generate a new token.
3. Under Repository access choose Only select repositories, then `plus-one-data`.
4. Under Permissions, set Contents to Read and write. Leave everything else as is.
5. Pick the longest expiry offered and copy the token.
6. In the app, tap the gear, enter your username, the repo name and the token, then tap Save and sync.

Repeat step 6 in each copy of the app (Safari, Home Screen, a PC browser). The token stays on that device. When it expires the app says GitHub rejected the token, and you paste a new one.

Syncing merges sessions by ID, so syncing twice or after a session logged offline never duplicates anything.

## Changing equipment steps

Weights move along a ladder per exercise. The ladders are in [src/domain/equipment.ts](src/domain/equipment.ts), and [src/domain/catalogue.ts](src/domain/catalogue.ts) says which exercise uses which. Plates step by 2.5 kg per side, the bench bar by 5 kg and the lat pulldown stack by 5 kg. The pushdown stack goes up 2.5 kg at a time to 17.5 kg, then 3.75 kg (21.25, 25, 28.75 and so on). The lateral raise, preacher curl and lying leg curl machines follow the Select stack (5 to 25 kg by 5, then by 7 to 95). The calf press goes 5, 15, 25 and on to 195 kg. The leg extension and pec deck stacks go up 7 kg at a time from 5 to 138, with two 2.5 kg add-on plates filling the gaps. The pec deck's stack is taken from Hammer Strength's spec (138 kg) and still needs checking at the gym. The hip abduction stack goes up 7 kg at a time to 63. The lat pullover and woodchop share the pushdown stack. The 45° back raise holds one plate (2.5, 5, 10, 15, 20 or 25 kg). Dumbbells go up 1 kg at a time to 10 kg, then by `DUMBBELL_ABOVE_10_STEP` (2.5 kg). The weight you log always wins over the suggestion.

## Development

```bash
npm install
npm test
npm run dev
```

`npm run build` type-checks and builds to `dist/`. `npm run icons` re-renders the PNG icons from `scripts/icon.svg`. Pushing to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`.

The scene behind each screen is in [src/ui/scene](src/ui/scene). Its paintings were generated by a script that isn't in this repo. The Inter font files there are a subset, under the [SIL Open Font License](http://scripts.sil.org/OFL).

## Planned next

These are out of scope for the first version, and the data model already supports them.

- **Streak counter.** You train every other day, so a day counts if no gap between sessions is longer than 2 days. Every session already stores its date.
- **History chart.** Per exercise, built from the same session log.
