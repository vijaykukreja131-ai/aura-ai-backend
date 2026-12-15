# AURA AI — build status and next milestones

This repository remains the single AURA AI project. The Android app is an early native starter, not a finished APK.

## Current Android starter

- Native Android screen with text command input.
- Android speech-to-text using the system speech recognizer (Hindi locale requested).
- Opens an explicit allowlist: YouTube, WhatsApp, Chrome, Maps, Gmail, Camera and Phone.
- Opens Google search for a spoken/typed search command.
- Can prepare a WhatsApp text draft after an in-app confirmation. Android opens WhatsApp with the text; the user must choose the recipient, review it and press Send. AURA does not send messages silently or read contacts.

Example commands:
- `YouTube kholo`
- `WhatsApp kholo`
- `Google par Nagpur weather search karo`
- `WhatsApp message: Hello Amit`

## Existing web/backend app

- Express backend entry point: `server.js`
- Existing browser app: `/test`
- Authenticated chat endpoint: `POST /api/chat`
- Existing chat endpoint expects a valid Supabase user access token in the Authorization Bearer header.
- AI provider keys stay on the server as environment variables. Never put OpenAI or Gemini secret keys in the Android app or commit them to Git.

## Not finished yet

- Android app has not been built into an APK or device-tested in this repository workflow.
- Native Android login and secure connection to the existing authenticated chat endpoint still need to be implemented.
- The app does not yet understand free-form AI commands such as "Amit ko WhatsApp par message bhejo" end-to-end; current WhatsApp draft command uses the explicit format above.
- Contact lookup, background wake-word listening, arbitrary screen tapping, file access, and unattended actions are not implemented.
- Windows desktop agent is a separate early prototype and has not been validated on a Windows PC.

## Completion plan

1. Verify backend health and configured provider environment variables on the actual hosting service.
2. Add native Android sign-in using Supabase's supported Android client and connect chat requests to `/api/chat` with the user's access token.
3. Add a command interpreter that proposes an action, explains what it will do, and requires confirmation for messaging or other sensitive actions.
4. Add optional Android AccessibilityService only as an explicitly enabled feature with a persistent disclosure/stop control. Keep message sending and payments under user confirmation.
5. Build debug/release APKs, install on a real Android phone, and test voice, network failures, login expiry, app-not-installed cases and Hindi/English commands.
6. Validate the Windows agent separately and then connect both clients to the same authenticated AURA backend and user memory.

## Required configuration before a real end-to-end test

- A deployed HTTPS backend URL.
- Supabase project URL and client-safe publishable/anon key for the Android client.
- Supabase Auth configured for the intended sign-in method.
- Server-side AI provider key(s), and any optional search provider key, configured only in the hosting provider's secret/environment settings.
- Android Studio and Android SDK on a computer to build the APK.

Do not share passwords, OTPs, access tokens or provider secret keys in chat.
