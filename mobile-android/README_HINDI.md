# AURA AI Android — first mobile MVP

This starter Android app adds voice/text commands to open a small, explicit list of installed apps.

## Supported commands
- YouTube kholo
- WhatsApp kholo
- Chrome kholo
- Google Maps kholo
- Gmail kholo
- Camera kholo
- Phone kholo
- Google par Nagpur weather search karo

The app only launches these listed apps or opens a Google search. It does not read messages, send messages, tap arbitrary controls, access files, or make payments.

## Build APK
1. Install Android Studio on a Windows/Mac computer.
2. Open the `mobile-android` folder in Android Studio.
3. Let Gradle sync finish (Android Studio may download Gradle/SDK components).
4. Choose Build > Build Bundle(s) / APK(s) > Build APK(s).
5. Install the generated debug APK on your Android phone.

## Next milestones
1. Connect the existing authenticated AURA chat/backend.
2. Add Android Accessibility-based actions only after explicit user opt-in, with visible controls and confirmation for sensitive actions.
3. Add app settings and Hindi/English language selection.

This is source code, not a compiled or tested APK yet.
