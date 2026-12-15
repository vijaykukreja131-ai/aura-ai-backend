# AURA AI Android — starter build

Yeh purane AURA AI project ka Android starter hai. Yeh abhi source code hai, compiled ya device-tested APK nahi.

## Abhi kya kar sakta hai
- Text command type karna.
- Phone ke speech recognizer se Hindi voice command lena.
- YouTube, WhatsApp, Chrome, Maps, Gmail, Camera aur Phone open karna (agar installed hon).
- Google search kholna.
- WhatsApp message ka draft tayyar karna. AURA confirmation maangta hai, phir WhatsApp share screen kholta hai. Aap recipient choose karte hain, message check karte hain aur khud Send dabate hain. AURA background mein message send nahi karta.

## Example commands
- `YouTube kholo`
- `WhatsApp kholo`
- `Google par Nagpur weather search karo`
- `WhatsApp message: Hello Amit`

WhatsApp message ke liye abhi exact format `WhatsApp message: <message>` use karein. Recipient WhatsApp mein manually select karna hoga.

## APK kaise build karein
1. Windows/Mac computer par Android Studio install karein.
2. GitHub repository download karein ya clone karein.
3. Android Studio mein repository ka `mobile-android` folder open karein.
4. Gradle sync complete hone dein.
5. Build > Build Bundle(s) / APK(s) > Build APK(s) select karein.
6. Generated debug APK phone par install karke test karein.

## Abhi baaki hai
- Native Supabase login aur existing AURA backend chat se secure connection.
- Natural language command understanding (jaise "Amit ko WhatsApp par hello bhejo").
- App ko real phone par build/test karna.
- Windows agent ka separate test.

API secret keys Android app mein kabhi na daalein. OpenAI/Gemini keys sirf backend hosting ke environment secrets mein rakhein. APK banane aur real device test ke baad hi ise ready keh sakte hain.
