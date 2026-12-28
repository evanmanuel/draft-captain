# MOBA Strategy (working name, first called Draft Captain)
Draft helper for Mobile Legends, web test version. Open `index.html` through a web server.
- `engine.js`: scoring rules, no page access. `app.js`: screens. `text.js`: English and Indonesian. `style.css`: colours and layout. `icons.js`: Material Symbols icons (Google, Apache License 2.0). `setup.json`: the owner's permanent rating changes.
- Tests: `node --test tools/test_engine.js`
- New data: `python3 -I tools/build_data.py <checkout of github.com/achedon12/mlbb> data.json`, then update `MEASURED` in `app.js`.
- Before a store release: remove the Setup page, get permission from Rone Arena and Moonton, add ads.

## Data and credits
`data.json` is not covered by any licence of this repository. Hero facts come from the [Mobile Legends wiki](https://mobilelegends.fandom.com) (CC BY-SA), and scores from the [Rone Arena API](https://arena.rone.dev), both through [achedon12/mlbb](https://github.com/achedon12/mlbb). Game data © Moonton. This project is not made or approved by Moonton.
