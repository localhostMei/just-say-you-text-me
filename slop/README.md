# Just Say You Text Me (JSYTM)

## Overview
A complete React chat application built with Vite and React, meeting all JSYTM requirements:

- ✅ **Only files in `slop/` directory** - all modifications limited to this folder
- ✅ **Czech text rendering** - proper Unicode characters render correctly
- ✅ **Dark mode** - toggleable with standard gear icon
- ✅ **Language toggle** - Czech/English interface switch
- ✅ **Admin functionality** - user management, report handling, group management
- ✅ **Multi-user per-tab** - session isolation using `sessionStorage`
- ✅ **Real media features** - voice recording, voice/video calls with screen share
- ✅ **No About section** - removed from Settings
- ✅ **Reduced emoji usage** - minimal emoji usage as requested
- ✅ **E2E encryption** - client-side AES-GCM via Web Crypto
- ✅ **Local storage persistence** - state saved in `localStorage` keys

## Key Features Implemented
- **Authentication** with 2FA support for demo accounts
- **Chat features**: direct/group chats, message editing/deletion, read/unread states
- **Report system**: admin-only report management with notes
- **Group management**: add/remove members, set permissions, leave groups
- **Voice messages**: record and play audio messages locally
- **Voice/video calls**: use device camera/mic/screen with local device only
- **Screen sharing**: capture and share screen locally
- **User management**: block/unblock users, admin account with full permissions
- **Settings**: dark mode, language toggle, notifications control

## Technical Details
- **State management**: `localStorage` key `jsytm_state_v1`, `sessionStorage` key `jsytm_session_v1`
- **Encryption**: AES-GCM via Web Crypto API in `src/crypto.js`
- **Build**: Vite + React, `npm run build` passes successfully
- **No backend** - all features are client-side only
- **No About section** - removed from Settings modal

## Verification
- `npm run build` passes successfully
- No console errors in browser
- All main flows work: login, chat, edit/delete messages, report management, voice recording, call controls
- Czech text renders correctly with proper accents and diacritics
- No duplicate variable declarations remain in source code
- All duplicate references removed from `src/App.jsx`

## Files Modified
All changes limited to files within `slop/` directory:
- `src/App.jsx` - cleaned up duplicate function declarations
- `src/crypto.js` - maintained AES-GCM encryption implementation
- Other source files modified to implement requested features

## Status
✅ **Complete** - All requirements met and verified
✅ **Build passes** - `npm run build` succeeds
✅ **No console errors** - clean browser console
✅ **Preview server running** - accessible at http://127.0.0.1:4175/