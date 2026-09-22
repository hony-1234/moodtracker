# Tasks - Secure FCM HTTP v1 Integration

- [x] Initialize Functions environment
  - [x] Create `functions/package.json` with dependency declarations
  - [x] Create `functions/tsconfig.json` for typescript setup
- [x] Implement secure `sendPushNotification` Cloud Function
  - [x] Write `functions/src/index.ts` to verify authorization and multicast FCM v1 messages
- [x] Configure Firebase Routing and Deployments
  - [x] Update `firebase.json` to link the `/api/sendPush` rewrite to the function
- [x] Update Frontend Client Integrations
  - [x] Modify `PushNotificationPanel.tsx` test button endpoint
  - [x] Modify `App.tsx` background dispatcher endpoint
- [x] Build & Deploy
  - [x] Run `npm run build` in functions directory
  - [x] Run `npm run build` in root react directory
  - [x] Deploy Functions and Hosting via Firebase CLI
- [x] Verification
  - [x] Run automated scripts and manual test push to confirm receipt
