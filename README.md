# MOBA Strategy
Draft helper for Mobile Legends, web test version. Open `index.html` through a web server.
- `engine.js`: scoring rules, no page access. `app.js`: screens. `text.js`: English and Indonesian. `style.css`: colours and layout. `icons.js`: Material Symbols icons (Google, Apache License 2.0). `setup.json`: the owner's permanent rating changes.
- Tests: `node --test tools/test_engine.js`
- New data: `.github/workflows/refresh-data.yml` runs every Tuesday, 10:43 Makassar time, with a backup on Wednesday. It builds `data.json` and `measured.json`, runs `tools/check_data.js`, and updates the site only if the checks pass. To run it by hand, open Actions, Refresh data, Run workflow.
- Before a store release: remove the Setup page, get permission from Rone Arena and Moonton, add ads.

## Data and credits
`data.json` is not covered by any licence of this repository. Hero facts come from the [Mobile Legends wiki](https://mobilelegends.fandom.com) (CC BY-SA), and scores from the [Rone Arena API](https://arena.rone.dev), both through [achedon12/mlbb](https://github.com/achedon12/mlbb). Game data © Moonton. This project is not made or approved by Moonton.
