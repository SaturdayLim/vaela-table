# The Gantry table

Player app for the **Gantry table** (Vaela): **[open the app](https://saturdaylim.github.io/vaela-table/)**. The DM posts every turn there; private letters arrive in each player's sealed inbox.

Install it on a phone: open the link, then **Share** and **Add to Home Screen** (iPhone), or **Install app** from the browser menu (Android).

## Every turn, newest first

- [Turn 5: What the Boy Said](story/0005-what-the-boy-said.md)
- [Turn 4: At the Door](story/0004-at-the-door.md)
- [Turn 3: The Runner](story/0003-the-runner.md)
- [Turn 2: A Companion Volunteers](story/0002-a-companion-volunteers.md)
- [Turn 1: The Lamp and Pick](story/0001-the-lamp-and-pick.md)

## For the DM

`npm install`, then `npm run dev` for a local preview. `npm run seal` seals `private/` into `sealed/`; `npm run leak-check` must pass before every push. Pushing to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`.
