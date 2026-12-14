# SlotBook Mobile — Android + iOS app with Expo

> **Practice project, not client work.** A small React Native (Expo) app that shows how I build mobile apps on top of an existing Supabase backend.

It is the mobile version of the public booking page of [SlotBook](https://github.com/Mnaia59/slotbook-service-scheduler) (live web demo: https://slotbook-demo.lovable.app/book/bright-minds).

## Try it on Android
Download the APK (demo build, 68 MB): https://github.com/Mnaia59/slotbook-mobile/releases/latest

## Screenshots (real Android phone, 14 Dec 2026)
<img src="docs/screen_1_start.png" width="260" alt="Start screen: service, dates, deposit"> <img src="docs/screen_2_slots.png" width="260" alt="Free times for Tue 15 Dec, deposit £10">

## What it does
- Loads the business, its services and opening hours from Supabase (same database as the web app).
- Shows only open days for the next 14 days.
- Calculates free times in the **business time zone**, hiding times that are already booked (busy times come from a database function that never exposes customer details).
- Shows the deposit, then sends the customer to the web page to pay, with the chosen service, date and time already selected there (Stripe Checkout stays on the server, never in the app).
- Pull to refresh, loading and error states, accessible buttons.

## Security
- The app holds only the public Supabase URL + publishable key. Data is protected by Row Level Security, so the app can read only what the public booking page can read.
- No secret keys in the app (anyone can unpack an APK).

## Checks
- Tested on a real Android phone (APK from EAS): data, free times and the web hand-off work
- TypeScript: 0 errors (`npx tsc --noEmit`)
- Android bundle builds (`npx expo export --platform android`)
- Slot logic shared with the web app (`src/lib/slots.ts`, covered by tests in the web repo)

## Build
- Android APK: `eas build -p android --profile preview` (EAS cloud build, no Android Studio needed)
- iOS: EAS cloud build + TestFlight (needs the owner's Apple Developer account)

## Stack
Expo SDK 58 · React Native · TypeScript · Supabase · EAS Build

Built by Mustapha Naia — I build, fix and launch web and mobile apps made with AI tools.
