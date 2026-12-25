# Shadxt

This template should help get you started developing with React in WXT.

## Feature Roadmap

### Next up (in order)

1. [ ] Merge the Drive sync PR ([#13](https://github.com/ardzero/moodmark/pull/13))
2. [ ] Bring over DX improvements from the Mitty extension repo
3. [ ] Turn the repo into a monorepo (`apps/extension` + `apps/web`)
4. [ ] Add the Moodmark website in `apps/web` at moodmark.nexzen.sh (landing page + privacy policy, needed to publish the Google consent screen)

### Features

- [x] Favourite tag on the popup
- [x] Add favicons in front of the site names
- [x] add undo button on the toast when someone deletes a bookmark or bookmarks
- [x] cntrl/cmd + z should undo delete (unless a text input is selected)
- [x] Add custom backgrounds
- [x] Edit / delete tags in settings
- [x] Default open tags settings (what tags should be shown whenever they open Moodmark, default would be all)
- [x] Add dialog to import so user can choose to either import all or select specific sites to import
- [x] Static image previews: with the live toggle off, cards show screenshots taken from the board and load the site on hover
- [x] images & videos board (/media + right click context menu on imgs/videoes to save images or videos with optional tag and custom title) (cltr/cmd+v and drag and drop should work for imgs on image board)
- [x] add display options to moodmark boad
- [x] design analysis tab add
- [x] Design analysis
- [x] excalidraw board (Canvas Mode) (should have ability to drag and drop a saved moodmark/img/video directly on to the canvas)
- [ ] improve gallery viewer
- [ ] make setting a dialog
- [x] Free syncing across devices using GDrive (moodmarks, media, tags)
- [ ] canvas live collab session like excalidraw.com
- [ ] Arrow down to hide the bottom nav
