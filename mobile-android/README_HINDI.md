# AURA AI Android — starter app

Yeh original AURA AI project ka Android app hai. APK build ho sakti hai, lekin real phone par end-to-end testing abhi baaki hai.

## Abhi implemented
- Supabase email/password sign-up aur sign-in.
- Access/refresh tokens Android Keystore-backed AES-GCM encryption ke saath local save.
- App restart ke baad saved session restore; sign out par local session clear.
- Existing AURA backend ke `/api/chat` endpoint par authenticated AI chat.
- HTTP 401 par refresh-token flow aur ek retry.
- Hindi system speech recognition.
- Native Hindi text-to-speech playback through a `Speak answer` button.
- Typed aur spoken commands dono ek hi local command handler use karte hain.
- YouTube, WhatsApp, Chrome, Maps, Gmail, Camera aur Phone open karne ke shortcuts (agar app installed ho).
- Google search shortcut.
- Unknown/general questions AURA AI backend ko bheje jaate hain.
- WhatsApp draft ke liye confirmation; recipient select karna, message check karna aur Send dabana user ka kaam hai.

## Example commands
- `YouTube kholo`
- `WhatsApp kholo`
- `Google par Nagpur weather search karo`
- `WhatsApp message: Hello Amit`
- `Mujhe India ke baare mein batao`

WhatsApp message ke liye abhi exact format `WhatsApp message: <message>` use karein. AURA message apne aap send nahi karta.

## Abhi baaki hai
- Latest source changes ke baad fresh APK build verify karna.
- Real Android phone par Supabase login, session restore, AI reply aur memory continuity test karna.
- Native chat history screen.
- Native Hindi TTS playback through Speak answer; selected conversation reply is restored for playback.
- Native image upload.
- Better natural-language phone-action planning with confirmation.
- Windows agent ka separate test aur baad mein shared AURA account/backend se integration.

## Security
- App mein sirf Supabase publishable key hai. Supabase service-role key aur OpenAI/Gemini/Tavily secrets backend hosting ke environment secrets mein hi rahenge.
- Access/refresh tokens Android Keystore AES-GCM encryption ke saath store hote hain.
- WhatsApp recipient aur final Send user ke control mein rehte hain.
- UPI/banking secrets, PIN, OTP ya passwords kabhi chat mein share na karein.

## Build
GitHub Actions workflow `.github/workflows/android-build.yml` debug APK build karta hai aur `aura-android-debug` artifact upload karta hai. Build success ke baad bhi real phone par install karke test karna zaroori hai.
