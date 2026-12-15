# AURA AI — current build status

This is the continuation of the original AURA AI project. The native Android starter is connected in source to the existing Supabase project and AURA backend.

## Android app currently implemented
- Supabase email/password sign-up and sign-in.
- Access and refresh tokens encrypted locally with Android Keystore AES-GCM.
- Session restore after app restart and sign-out clearing the local session.
- Authenticated requests to the existing `POST /api/chat` endpoint.
- Access-token refresh and one retry after HTTP 401.
- Hindi system speech recognition.
- Native Hindi text-to-speech playback through a `Speak answer` button.
- Typed and spoken commands use the same local command handler.
- Explicit app shortcuts for YouTube, WhatsApp, Chrome, Maps, Gmail, Camera and Phone.
- Google search shortcut.
- WhatsApp draft flow with confirmation; user selects recipient, reviews and sends manually.
- Unknown/general questions are sent to AURA's AI backend.

## Latest build milestone
- GitHub Actions debug APK build previously completed successfully.
- The debug APK artifact was uploaded as `aura-android-debug`.
- A later source change routes typed commands through the same handler as voice commands; this automatically triggers a fresh Android build.
- A successful compile is not proof of real-device functionality.

## Not yet verified / not finished
- Latest post-change APK build result must be checked.
- Native sign-in, session refresh, chat response and private memory must be tested end-to-end on a real Android device.
- Hindi/English speech recognition quality varies by device and installed speech service.
- Chat history screen, spoken AI replies (TTS), image upload in native app, robust natural-language action planning and user-confirmed additional phone actions are not implemented natively yet.
- Background wake-word listening is not implemented natively.
- Windows desktop agent remains a separate prototype and needs its own test.

## Security boundaries
- Supabase publishable key is client-side; never place Supabase service-role or OpenAI/Gemini/Tavily secret keys in Android source.
- WhatsApp sending and payments must remain user-confirmed. The app must not silently send messages or approve payments.
- Keep authentication tokens encrypted and never print them in logs or share them in chat.

## Next verification sequence
1. Confirm the fresh GitHub Actions build succeeds after the latest code change.
2. Download the latest debug APK artifact and test on a real Android phone.
3. Verify sign-up/sign-in, app restart session restore, chat response, memory continuity, expired-session refresh and network error handling.
4. Fix any runtime failures before adding more features.
5. Add native TTS and chat history, then improve safe phone-action handling.
6. Validate Windows integration separately.

Do not call AURA finished until the real-device tests pass.
