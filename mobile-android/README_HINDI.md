# AURA AI Android — starter build

Yeh purane AURA AI project ka Android starter hai. Yeh abhi source code hai, compiled ya device-tested APK nahi.

## Current connected features
- Supabase email/password signup aur sign-in.
- Access/refresh tokens Android Keystore-backed AES-GCM encryption ke saath local save hote hain.
- Existing AURA backend ke `/api/chat` endpoint se authenticated AI chat.
- Session refresh aur backend par account-specific conversation/memory ka reuse.
- Hindi speech recognition se command input; unknown questions AURA AI backend par bheje jaate hain.

## Abhi kya kar sakta hai
- Supabase email/password se account create aur sign in karna.
- Login session ko Android Keystore se encrypt karke phone par save karna; sign out par session clear hota hai.
- Existing AURA backend ke `/api/chat` endpoint se AI reply lena; purani account memory aur conversation backend ke Supabase records se aati hai.
- Text command type karna.
- Phone ke speech recognizer se Hindi voice command lena.
- YouTube, WhatsApp, Chrome, Maps, Gmail, Camera aur Phone open karna (agar installed hon).
- Google search kholna.
- Unknown natural-language questions ko AURA ke AI backend par bhejna.
- WhatsApp message ka draft tayyar karna. AURA confirmation maangta hai, phir WhatsApp share screen kholta hai. Aap recipient choose karte hain, message check karte hain aur khud Send dabate hain. AURA background mein message send nahi karta.

## Example commands
- `YouTube kholo`
- `WhatsApp kholo`
- `Google par Nagpur weather search karo`
- `WhatsApp message: Hello Amit`

WhatsApp message ke liye abhi exact format `WhatsApp message: <message>` use karein. Recipient WhatsApp mein manually select karna hoga.

## Security aur limitations
- Supabase publishable key app mein client-side use hoti hai; service-role key aur OpenAI/Gemini keys app mein nahi hain.
- Access/refresh tokens Android Keystore-backed AES-GCM encryption ke saath local store hote hain.
- WhatsApp draft par confirmation hota hai; recipient aur Send user khud choose karta hai.
- Android native app mein abhi background wake-word listening, contact/message reading, unattended UI control ya payment execution nahi hai.
- Backend deployment aur Supabase project ki live configuration alag se verify karni hogi.

## Security aur limitations
- App mein sirf Supabase publishable key hai; service-role key aur OpenAI/Gemini provider secrets server-side hi rehte hain.
- WhatsApp draft par confirmation hota hai; recipient aur Send user khud choose karta hai.
- Background wake-word listening, contacts/messages reading, unattended UI control aur payment execution native app mein enabled nahi hain.

## APK kaise build karein
1. Windows/Mac computer par Android Studio install karein.
2. GitHub repository download karein ya clone karein.
3. Android Studio mein repository ka `mobile-android` folder open karein.
4. Gradle sync complete hone dein.
5. Build > Build Bundle(s) / APK(s) > Build APK(s) select karein.
6. Generated debug APK phone par install karke test karein.

## Abhi baaki hai
- Login/session aur chat ka automated build/device testing.
- Better AI-based intent detection for phone actions; abhi local app shortcuts limited hain.
- Natural language command understanding (jaise "Amit ko WhatsApp par hello bhejo").
- App ko real phone par build/test karna.
- Windows agent ka separate test.

API secret keys Android app mein kabhi na daalein. OpenAI/Gemini keys sirf backend hosting ke environment secrets mein rakhein. APK banane aur real device test ke baad hi ise ready keh sakte hain.
