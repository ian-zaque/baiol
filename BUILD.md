# Build Baiol for iOS and Android

This guide explains how to run, install, and publish Baiol on phones. Baiol is an **Expo** app. You use Expo to develop and build it. You do **not** need a Mac to produce an iPhone build: Expo’s cloud build service (EAS Build) can compile iOS from Windows.

There are two pieces:

1. **The app** (`mobile`) — installed on iOS and Android. Lists are saved on the host phone.
2. **The relay** (`api`) — a small NestJS server. Share links work only while the host app is open, and only if both phones can reach this relay.

A store build of the app is not enough by itself. Guests need a public relay URL.

## What you need

| Goal | What to use | Paid accounts |
| --- | --- | --- |
| Try the app in a browser | Node.js, Expo | None |
| Develop on a phone | Expo + a reachable relay | None |
| Install a test APK on Android | EAS Build, or Android Studio on your PC | Free Expo account |
| Install a test build on an iPhone | EAS Build | Expo account + Apple Developer Program |
| Publish to Google Play | EAS Build + EAS Submit | Google Play Console |
| Publish to the Apple App Store | EAS Build + EAS Submit | Apple Developer Program |

You do **not** need Supabase, a database, or a login service.

### Accounts and costs

- **Expo account** — free. Needed for cloud builds. Sign up at [expo.dev](https://expo.dev).
- **Apple Developer Program** — required to install Baiol on a real iPhone and to publish to the App Store. Apple charges a yearly fee.
- **Google Play Console** — required to publish on Google Play. Google charges a one-time fee.
- **A host for the relay** — Railway, Render, Fly.io, or any Node host with HTTPS and WebSockets. The current app config already points at `https://baiol-production.up.railway.app`. After this rebuild, that server must run the **new relay**, not the old database API.

### Your computer

- Node.js **22.13 or newer** (Expo SDK 57 requirement)
- npm
- Git
- Windows is enough for cloud builds of both Android and iOS

Local iOS builds need a Mac with Xcode. Local Android builds need Android Studio. Cloud builds skip both.

## 1. Install the project

Open a terminal in the repo folder (the folder that contains `api` and `mobile`).

```bash
npm install --prefix api
npm install --prefix mobile
```

Copy the env examples.

On PowerShell:

```powershell
Copy-Item api\.env.example api\.env
Copy-Item mobile\.env.example mobile\.env
```

On macOS or Linux:

```bash
cp api/.env.example api/.env
cp mobile/.env.example mobile/.env
```

## 2. Run the relay

The relay stores no lists. It only forwards share-link traffic to the host phone.

Edit `api/.env`:

```env
PORT=3000
APP_SCHEME=baiol
API_PUBLIC_URL=http://localhost:3000
WEB_APP_URL=http://localhost:8081
```

Start it:

```bash
npm run start:dev --prefix api
```

Open [http://localhost:3000/health](http://localhost:3000/health). You should see `{ "ok": true }`.

Leave this terminal running.

## 3. Point the app at the relay

Edit `mobile/.env`. `EXPO_PUBLIC_API_URL` is baked into the app when it starts or builds. Use an address the **phone** can open.

| Where the app runs | `EXPO_PUBLIC_API_URL` |
| --- | --- |
| Browser on this computer | `http://localhost:3000` |
| Android emulator | `http://10.0.2.2:3000` |
| iPhone Simulator (Mac only) | `http://localhost:3000` |
| Real phone on the same Wi-Fi | `http://YOUR_LAN_IP:3000` |
| Test or store build used away from your PC | `https://YOUR-PUBLIC-RELAY` |

Find your LAN IP on Windows with `ipconfig`. Use the IPv4 address, for example `192.168.0.10`.

The phone and the computer must be on the same Wi-Fi for a LAN URL. Allow Node through the Windows firewall on port 3000.

Restart Expo after changing `mobile/.env`.

## 4. Develop on a phone

You can develop in three ways.

### Browser (fastest)

In a second terminal:

```bash
npm run web --prefix mobile
```

Open [http://localhost:8081](http://localhost:8081).

### Expo Go (quick phone preview)

```bash
npm start --prefix mobile
```

Scan the QR code with Expo Go. Expo Go is fine for a first look. For a real Baiol install, use a development build or a preview build.

SDK 57 Expo Go may not be on the public stores yet. If Expo Go says the project is incompatible, use a development build instead.

### Development build (recommended while coding)

A development build is Baiol itself, with Expo’s developer tools inside. `expo-dev-client` is already installed.

**Cloud build from Windows (easiest):**

```bash
npm install --global eas-cli
eas login
cd mobile
eas build --platform android --profile development
eas build --platform ios --profile development
```

Install the finished build from the link EAS prints, then start the bundler:

```bash
npm start --prefix mobile
```

Open the Baiol development app and connect to the bundler.

**Local Android build (Windows, Android Studio installed):**

```bash
cd mobile
npx expo run:android
```

**Local iOS build:** Mac + Xcode only:

```bash
cd mobile
npx expo run:ios
```

Rebuild the native app after changing `app.json`, adding a native library, or upgrading the Expo SDK. Day-to-day JavaScript changes only need `npx expo start`.

## 5. Deploy the relay so phones can share lists

A store or preview build cannot use `localhost`. Deploy `api` to a public HTTPS host that supports WebSockets.

On the host, set:

```env
PORT=3000
APP_SCHEME=baiol
API_PUBLIC_URL=https://YOUR-PUBLIC-RELAY
WEB_APP_URL=https://YOUR-WEB-APP-OR-PLACEHOLDER
```

Typical start commands:

```bash
npm install --prefix api
npm run build --prefix api
npm run start:prod --prefix api
```

Confirm `https://YOUR-PUBLIC-RELAY/health` returns `{ "ok": true }`.

If you already use Railway at `https://baiol-production.up.railway.app`, redeploy this rebuilt `api` there. The old Supabase/login API will not work with the new app.

Then set the same public URL as `EXPO_PUBLIC_API_URL` for every phone build.

## 6. Make an installable test build

Use the **preview** profile. It produces an app you can install without the App Store or Play Store. It does not include developer tools.

### Set the API URL for cloud builds

`mobile/.env` stays on your computer. EAS does not upload it. Store the URL on Expo:

```bash
cd mobile
eas env:set --name EXPO_PUBLIC_API_URL --value https://YOUR-PUBLIC-RELAY --environment preview --visibility plaintext
eas env:set --name EXPO_PUBLIC_API_URL --value https://YOUR-PUBLIC-RELAY --environment production --visibility plaintext
```

Use `https://` for any build that leaves your Wi-Fi.

### Android APK

```bash
cd mobile
eas build --platform android --profile preview
```

When the build finishes, open the link, download the APK, and install it on the phone. Allow installs from that source if Android asks.

You can also use the existing script:

```bash
npm run eas:android --prefix mobile
```

### iPhone

A real iPhone install needs the paid Apple Developer Program.

1. Register the iPhone:

```bash
cd mobile
eas device:create
```

2. Build:

```bash
eas build --platform ios --profile preview
```

3. Open the install link on that iPhone.

Only devices registered **before** the build can install an ad hoc iPhone build. After adding a new iPhone, run `eas device:create` and build again.

The existing iOS script is:

```bash
npm run eas:ios --prefix mobile
```

### Build both platforms

```bash
cd mobile
eas build --platform all --profile preview
```

## 7. Publish to the stores

Store builds are for Google Play and the Apple App Store / TestFlight. People install those builds from the store, not from an APK link.

### Before the first store build

1. Confirm `mobile/app.json` still has:
   - iOS bundle id: `com.baiol.app`
   - Android package: `com.baiol.app`
2. Set the production API URL (step 6).
3. Create the store listings:
   - Google Play Console: create the app `Baiol`
   - App Store Connect: create the app `Baiol`

Let EAS create signing credentials when it asks. Choose **Generate new keystore** for Android if you do not already have one.

### Android (Google Play)

```bash
cd mobile
eas build --platform android --profile production
eas submit --platform android
```

The production profile builds an `.aab`, which Play requires. The first `eas submit` can place the build on the internal testing track. Finish the store listing, screenshots, and content rating in Play Console, then promote the release.

### iOS (TestFlight and the App Store)

```bash
cd mobile
eas build --platform ios --profile production
eas submit --platform ios
```

After Apple processes the upload (often 10–15 minutes), the build appears in TestFlight. To ship publicly, complete the App Store listing and submit for review in App Store Connect.

You can submit iOS from Windows. You do not need Xcode for this path.

### Version numbers

`eas.json` uses remote app versions. Each store upload needs a new Android `versionCode` or iOS `buildNumber`. EAS can increment those for you when it asks.

## 8. Check that a phone build works

On the host phone:

1. Open Baiol and create a list.
2. Add an item. Close and reopen the app. The list should still be there.
3. Tap Share and copy the web link. Guests open that `https://YOUR-PUBLIC-RELAY/join/...` address in a browser.
4. Leave Baiol open in the foreground.

On a second phone or a browser:

1. Open the share link.
2. The guest screen should show **Online**.
3. Rename the list and edit an item. The host should see the change.
4. Send Baiol to the background on the host. The guest should show **Offline**.
5. Delete the list on the host. The guest should show **Deleted**.

If the guest stays Offline, the host phone cannot reach `EXPO_PUBLIC_API_URL`, or the relay is not running.

## 9. Everyday commands

Run these from the repo root unless noted.

| Task | Command |
| --- | --- |
| Start the relay | `npm run start:dev --prefix api` |
| Start the app for development | `npm start --prefix mobile` |
| Open the web app | `npm run web --prefix mobile` |
| Android development build (cloud) | `cd mobile` then `eas build --platform android --profile development` |
| iOS development build (cloud) | `cd mobile` then `eas build --platform ios --profile development` |
| Android test APK | `npm run eas:android --prefix mobile` |
| iOS test build | `npm run eas:ios --prefix mobile` |
| Store builds | `cd mobile` then `eas build --platform all --profile production` |
| Check a build | `cd mobile` then `eas build:list` |

## Troubleshooting

**The phone cannot load lists or share links**  
`EXPO_PUBLIC_API_URL` is wrong for that device. A real phone cannot use `localhost`. Use your LAN IP during development, or the public HTTPS relay for installed builds.

**Share works on Wi-Fi and fails on mobile data**  
The relay is still only on your computer. Deploy it publicly and rebuild the app with that URL.

**Guest sees Offline while the host app is open**  
Baiol disconnects from the relay when it is in the background. Keep the host app open. Also confirm `/health` on the relay.

**iPhone will not install a preview build**  
The device was not registered with `eas device:create` before that build, or the Apple Developer membership is missing.

**EAS build cannot find `EXPO_PUBLIC_API_URL`**  
Set it with `eas env:set` for the `preview` or `production` environment, then build again.

**Expo Go says the project is incompatible**  
Install a development build instead of Expo Go.

**Cleartext HTTP blocked**  
Android preview/dev builds allow HTTP because `usesCleartextTraffic` is on. Production should use HTTPS.

## Short answers

**Do I have to use Expo?**  
Yes. Baiol is an Expo / React Native project. Expo is the toolkit that runs and builds it.

**Do I have to use other services?**  
For phone installs from Windows, use an Expo account and EAS Build. For store release, add Google Play and/or Apple Developer. For sharing, host the relay on a public server. You do not need a database.

**How do I make it work on iOS and Android?**  
Deploy the relay, set `EXPO_PUBLIC_API_URL` to that public URL, build with EAS for each platform, then install the preview builds or submit the production builds to the stores.
