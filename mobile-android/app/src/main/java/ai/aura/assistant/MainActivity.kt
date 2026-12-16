package ai.aura.assistant

import android.app.Activity
import android.app.AlertDialog
import android.os.Bundle
import android.content.Intent
import android.speech.RecognizerIntent
import android.speech.tts.TextToSpeech
import android.net.Uri
import android.view.Gravity
import android.view.View
import android.widget.*
import android.graphics.Color
import android.util.Base64
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import org.json.JSONObject
import org.json.JSONArray
import java.net.HttpURLConnection
import java.net.URL
import java.io.OutputStreamWriter
import java.util.Locale
import java.util.concurrent.Executors

private const val SB_URL = "https://ijoexggyqgsilokrjlml.supabase.co"
private const val SB_KEY = "sb_publishable_GlrAnc5Cw-1cZMdqtZhOKw_7pfqYrIj"
private const val API_URL = "https://aura-ai-backend-bxsf.onrender.com"

private data class AuraSession(val access: String, val refresh: String)

private class SessionVault(context: android.content.Context) {
    private val prefs = context.getSharedPreferences("aura_session_v1", 0)
    private val alias = "aura_session_key_v1"

    private fun key(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getKey(alias, null) as? SecretKey)?.let { return it }
        val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        generator.init(KeyGenParameterSpec.Builder(
            alias, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
        ).setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setRandomizedEncryptionRequired(true).build())
        return generator.generateKey()
    }

    fun save(session: AuraSession) {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, key())
        val plain = JSONObject().put("access", session.access).put("refresh", session.refresh)
            .toString().toByteArray(Charsets.UTF_8)
        prefs.edit().putString("encrypted", Base64.encodeToString(cipher.iv + cipher.doFinal(plain), Base64.NO_WRAP)).apply()
    }

    fun load(): AuraSession? {
        val raw = prefs.getString("encrypted", null) ?: return null
        return try {
            val bytes = Base64.decode(raw, Base64.NO_WRAP)
            require(bytes.size > 12)
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, bytes.copyOfRange(0, 12)))
            val data = JSONObject(String(cipher.doFinal(bytes.copyOfRange(12, bytes.size)), Charsets.UTF_8))
            AuraSession(data.getString("access"), data.getString("refresh"))
        } catch (_: Exception) {
            clear()
            null
        }
    }

    fun clear() { prefs.edit().remove("encrypted").apply() }
}

class MainActivity : Activity() {
    private val worker = Executors.newSingleThreadExecutor()
    @Volatile private var session: AuraSession? = null
    private lateinit var vault: SessionVault
    private lateinit var authPanel: LinearLayout
    private lateinit var chatPanel: LinearLayout
    private lateinit var email: EditText
    private lateinit var password: EditText
    private lateinit var prompt: EditText
    private lateinit var answer: TextView
    private lateinit var conversation: LinearLayout
    private lateinit var chatScroll: ScrollView
    private val chatPrefs by lazy { getSharedPreferences("aura_chat_history_v1", MODE_PRIVATE) }
    private var currentThreadId: String = ""
    private var pendingWhatsAppMessage: String? = null
    private lateinit var status: TextView
    private val speechRequest = 101
    private var tts: TextToSpeech? = null
    @Volatile private var ttsReady = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        vault = SessionVault(applicationContext)
        session = vault.load()
        tts = TextToSpeech(applicationContext) { result ->
            ttsReady = result == TextToSpeech.SUCCESS
            if (ttsReady) tts?.language = Locale("hi", "IN")
        }
        buildUi()
        showSession()
    }

    override fun onDestroy() {
        worker.shutdown()
        tts?.stop()
        tts?.shutdown()
        tts = null
        super.onDestroy()
    }

    private fun buildUi() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(24, 28, 24, 24)
            setBackgroundColor(Color.rgb(12, 24, 48))
        }
        val scroll = ScrollView(this).apply { addView(root) }
        root.addView(TextView(this).apply {
            text = "AURA AI"
            textSize = 30f
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
        })
        root.addView(TextView(this).apply {
            text = "Your personal AI assistant"
            textSize = 15f
            gravity = Gravity.CENTER
            setTextColor(Color.LTGRAY)
        })

        authPanel = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        email = EditText(this).apply {
            hint = "Email address"
            setSingleLine(true)
            inputType = android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS
        }
        password = EditText(this).apply {
            hint = "Password (minimum 6 characters)"
            setSingleLine(true)
            inputType = android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD
        }
        authPanel.addView(email, params())
        authPanel.addView(password, params())
        authPanel.addView(button("Create account") { auth(true) }, params())
        authPanel.addView(button("Sign in") { auth(false) }, params())
        root.addView(authPanel)

        chatPanel = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        chatPanel.addView(button("＋ New Chat") { createNewChat() }, params())
        chatPanel.addView(button("Chat History") { showChatHistory() }, params())
        chatPanel.addView(button("Enable WhatsApp message announcements") {
            try { startActivity(Intent(android.provider.Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)) }
            catch (_: Exception) { status.text = "Notification Access settings open nahi ho paayi." }
        }, params())
        chatPanel.addView(button("Sign out") {
            session = null
            vault.clear()
            showSession()
        }, params())
        prompt = EditText(this).apply {
            hint = "AURA se kuch bhi poochhein..."
            minLines = 3
            setTextColor(Color.WHITE)
            setHintTextColor(Color.LTGRAY)
        }
        chatScroll = ScrollView(this).apply {
            setBackgroundColor(Color.rgb(17, 30, 52))
            isFillViewport = true
        }
        conversation = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(12, 12, 12, 12)
        }
        chatScroll.addView(conversation)
        chatPanel.addView(chatScroll, LinearLayout.LayoutParams(-1, dp(300)).apply { topMargin = 12 })
        renderHistory()
        chatPanel.addView(prompt, params())
        chatPanel.addView(button("Ask AURA") { runCommand(prompt.text.toString()) }, params())
        chatPanel.addView(button("🎙 Speak to AURA") { startVoice() }, params())
        chatPanel.addView(button("Clear chat on this phone") {
            AlertDialog.Builder(this).setTitle("Clear chat history?")
                .setMessage("This clears the conversation shown on this phone. Your account archive on the server is not deleted.")
                .setNegativeButton("Cancel", null)
                .setPositiveButton("Clear") { _, _ -> saveMessages(JSONArray()); renderHistory() }
                .show()
        }, params())
        answer = TextView(this).apply {
            text = "AURA ka jawab yahan dikhega."
            textSize = 16f
            setTextColor(Color.WHITE)
            setPadding(0, 22, 0, 18)
        }
        chatPanel.addView(answer, params())
        chatPanel.addView(button("🔊 Speak answer") { speakAnswer() }, params())
        root.addView(chatPanel)
        status = TextView(this).apply {
            textSize = 14f
            setTextColor(Color.LTGRAY)
            setPadding(0, 20, 0, 12)
        }
        root.addView(status)
        setContentView(scroll)
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()
    private fun params() = LinearLayout.LayoutParams(-1, -2).apply { topMargin = 12 }
    private fun button(label: String, action: () -> Unit) = Button(this).apply {
        text = label
        isAllCaps = false
        setOnClickListener { action() }
    }

    private fun showSession() {
        val signedIn = session != null
        authPanel.visibility = if (signedIn) View.GONE else View.VISIBLE
        chatPanel.visibility = if (signedIn) View.VISIBLE else View.GONE
        status.text = if (signedIn) "AURA account connected." else "Sign in to your AURA account."
    }

    private fun auth(signUp: Boolean) {
        val mail = email.text.toString().trim()
        val pass = password.text.toString()
        if (!android.util.Patterns.EMAIL_ADDRESS.matcher(mail).matches() || pass.length < 6) {
            status.text = "Valid email aur kam se kam 6-character password daalein."
            return
        }
        setAuthEnabled(false)
        status.text = "Account request process ho rahi hai..."
        worker.execute {
            try {
                val path = if (signUp) "/auth/v1/signup" else "/auth/v1/token?grant_type=password"
                val data = request("$SB_URL$path", JSONObject().put("email", mail).put("password", pass),
                    mapOf("apikey" to SB_KEY))
                val access = data.optString("access_token")
                val refresh = data.optString("refresh_token")
                runOnUiThread {
                    if (access.isNotBlank() && refresh.isNotBlank()) {
                        session = AuraSession(access, refresh)
                        vault.save(session!!)
                        showSession()
                        status.text = "AURA mein sign in ho gaya."
                    } else if (signUp) {
                        status.text = "Account request ho gayi. Email confirm karke Sign in karein."
                    } else {
                        status.text = data.optString("msg", data.optString("message", "Sign in nahi hua."))
                    }
                    setAuthEnabled(true)
                }
            } catch (e: Exception) {
                runOnUiThread { status.text = e.message ?: "Network error."; setAuthEnabled(true) }
            }
        }
    }

    private fun setAuthEnabled(enabled: Boolean) {
        for (i in 0 until authPanel.childCount) {
            val v = authPanel.getChildAt(i)
            if (v is Button) v.isEnabled = enabled
        }
    }

    private fun ensureThreads(): JSONArray {
        val saved = chatPrefs.getString("threads", null)
        if (saved != null) return try { JSONArray(saved) } catch (_: Exception) { JSONArray() }
        val legacy = try { JSONArray(chatPrefs.getString("messages", "[]")) } catch (_: Exception) { JSONArray() }
        val threads = JSONArray()
        val id = "chat-" + System.currentTimeMillis()
        threads.put(JSONObject().put("id", id).put("title", "Previous chat").put("messages", legacy))
        currentThreadId = id
        chatPrefs.edit().putString("threads", threads.toString()).putString("current_thread", id).remove("messages").apply()
        return threads
    }

    private fun activeThread(threads: JSONArray = ensureThreads()): JSONObject {
        val id = currentThreadId.ifBlank { chatPrefs.getString("current_thread", "").orEmpty() }
        for (i in 0 until threads.length()) {
            val thread = threads.optJSONObject(i) ?: continue
            if (thread.optString("id") == id) { currentThreadId = id; return thread }
        }
        val created = JSONObject().put("id", "chat-" + System.currentTimeMillis()).put("title", "New chat").put("messages", JSONArray())
        threads.put(created)
        currentThreadId = created.getString("id")
        chatPrefs.edit().putString("current_thread", currentThreadId).apply()
        return created
    }

    private fun saveThreads(threads: JSONArray) {
        chatPrefs.edit().putString("threads", threads.toString()).putString("current_thread", currentThreadId).apply()
    }

    private fun saveMessages(messages: JSONArray) {
        val threads = ensureThreads()
        activeThread(threads).put("messages", messages)
        saveThreads(threads)
    }

    private fun createNewChat() {
        val threads = ensureThreads()
        val created = JSONObject().put("id", "chat-" + System.currentTimeMillis()).put("title", "New chat").put("messages", JSONArray())
        threads.put(created)
        currentThreadId = created.getString("id")
        saveThreads(threads)
        answer.text = "AURA ka jawab yahan dikhega."
        prompt.setText("")
        renderHistory()
        status.text = "Nayi conversation shuru ho gayi."
    }

    private fun showChatHistory() {
        val threads = ensureThreads()
        val labels = ArrayList<String>()
        val ids = ArrayList<String>()
        for (i in threads.length() - 1 downTo 0) {
            val thread = threads.optJSONObject(i) ?: continue
            ids.add(thread.optString("id"))
            val messages = thread.optJSONArray("messages") ?: JSONArray()
            val preview = if (messages.length() > 0) messages.optJSONObject(0)?.optString("message").orEmpty() else "No messages yet"
            labels.add(thread.optString("title", "Chat") + " — " + preview.take(42))
        }
        if (labels.isEmpty()) return
        AlertDialog.Builder(this).setTitle("Your conversations")
            .setItems(labels.toTypedArray()) { _, which ->
                currentThreadId = ids[which]
                saveThreads(threads)
                val selectedMessages = activeThread(threads).optJSONArray("messages") ?: JSONArray()
                var lastReply = ""
                for (i in 0 until selectedMessages.length()) {
                    val item = selectedMessages.optJSONObject(i) ?: continue
                    if (item.optString("role") == "AURA") lastReply = item.optString("message")
                }
                answer.text = lastReply.ifBlank { "Is conversation mein abhi AURA ka jawab nahi hai." }
                renderHistory()
            }.setNegativeButton("Close", null).show()
    }

    private fun addHistory(role: String, message: String, targetThreadId: String? = null) {
        val threads = ensureThreads()
        val thread = if (targetThreadId == null) activeThread(threads) else {
            (0 until threads.length()).mapNotNull { threads.optJSONObject(it) }
                .firstOrNull { it.optString("id") == targetThreadId } ?: activeThread(threads)
        }
        val items = thread.optJSONArray("messages") ?: JSONArray()
        items.put(JSONObject().put("role", role).put("message", message))
        val trimmed = JSONArray()
        val start = (items.length() - 40).coerceAtLeast(0)
        for (i in start until items.length()) trimmed.put(items.getJSONObject(i))
        thread.put("messages", trimmed)
        if (thread.optString("title") == "New chat" && role == "You") thread.put("title", message.take(28).ifBlank { "New chat" })
        saveThreads(threads)
        renderHistory()
    }

    private fun renderHistory() {
        if (!::conversation.isInitialized) return
        conversation.removeAllViews()
        val threads = ensureThreads()
        val items = activeThread(threads).optJSONArray("messages") ?: JSONArray()
        if (items.length() == 0) {
            val welcome = TextView(this).apply { text = "Namaste! Main AURA hoon. Hindi ya English mein baat shuru karein."; setTextColor(Color.LTGRAY); textSize = 16f; setPadding(8, 18, 8, 18) }
            conversation.addView(welcome)
            return
        }
        for (i in 0 until items.length()) {
            val item = items.optJSONObject(i) ?: continue
            val isUser = item.optString("role") == "You"
            val bubble = TextView(this).apply {
                text = item.optString("message"); textSize = 15f; setTextColor(Color.WHITE); setPadding(14, 11, 14, 11)
                maxWidth = (resources.displayMetrics.widthPixels * 0.78f).toInt()
                setBackgroundColor(if (isUser) Color.rgb(35, 79, 133) else Color.rgb(37, 52, 73))
            }
            val line = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL; gravity = if (isUser) Gravity.END else Gravity.START; setPadding(0, 5, 0, 5)
                addView(bubble, LinearLayout.LayoutParams(-2, -2).apply { width = (resources.displayMetrics.widthPixels * 0.78f).toInt() })
            }
            conversation.addView(line)
        }
        chatScroll.post { chatScroll.fullScroll(View.FOCUS_DOWN) }
    }
    private fun speakAnswer() {
        val text = answer.text.toString().trim()
        if (text.isBlank() || text == "AURA ka jawab yahan dikhega." || text == "AURA is thinking...") {
            status.text = "Pehle AURA ka jawab aane dein."
            return
        }
        if (!ttsReady || tts == null) {
            status.text = "Hindi voice abhi ready nahi hai. Thodi der baad try karein."
            return
        }
        tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "aura_answer")
        status.text = "AURA jawab bol raha hai."
    }

    private fun askAura(raw: String) {
        val question = raw.trim()
        val current = session
        if (question.isBlank()) { status.text = "Pehle AURA se kuch poochhein."; return }
        if (current == null) { status.text = "Pehle sign in karein."; return }
        status.text = "AURA soch raha hai..."
        answer.text = "AURA is thinking..."
        val requestThreadId = currentThreadId
        addHistory("You", question, requestThreadId)
        worker.execute {
            try {
                var active = current
                var result = chat(active, question)
                if (result.first == 401) {
                    active = refresh(active)
                    session = active
                    vault.save(active)
                    result = chat(active, question)
                }
                val statusCode = result.first
                runOnUiThread {
                    if (statusCode in 200..299) {
                        answer.text = result.second.optString("reply", "No reply received.")
                        addHistory("AURA", answer.text.toString(), requestThreadId)
                        status.text = "Reply received."
                    } else {
                        answer.text = result.second.optString("error", "Request failed ($statusCode).")
                        status.text = "AURA request failed."
                    }
                }
            } catch (e: Exception) {
                runOnUiThread { answer.text = e.message ?: "Connection error."; status.text = "Connection problem." }
            }
        }
    }

    private fun chat(s: AuraSession, message: String): Pair<Int, JSONObject> =
        requestWithCode("$API_URL/api/chat", JSONObject().put("message", message),
            mapOf("Authorization" to ("Bearer " + s.access)))

    private fun refresh(old: AuraSession): AuraSession {
        val j = request("$SB_URL/auth/v1/token?grant_type=refresh_token",
            JSONObject().put("refresh_token", old.refresh), mapOf("apikey" to SB_KEY))
        val access = j.optString("access_token")
        val refresh = j.optString("refresh_token")
        if (access.isBlank() || refresh.isBlank()) throw IllegalStateException("Session expired. Dobara sign in karein.")
        return AuraSession(access, refresh)
    }

    private fun request(url: String, body: JSONObject, headers: Map<String, String>): JSONObject {
        val (code, json) = requestWithCode(url, body, headers)
        if (code !in 200..299) {
            throw IllegalStateException(json.optString("msg",
                json.optString("message", json.optString("error_description", json.optString("error", "Server error ($code)")))))
        }
        return json
    }

    private fun requestWithCode(url: String, body: JSONObject, headers: Map<String, String>): Pair<Int, JSONObject> {
        val c = (URL(url).openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 20000
            readTimeout = 60000
            doOutput = true
            setRequestProperty("Content-Type", "application/json")
            setRequestProperty("Accept", "application/json")
            headers.forEach { (k, v) -> setRequestProperty(k, v) }
        }
        try {
            OutputStreamWriter(c.outputStream, Charsets.UTF_8).use { it.write(body.toString()) }
            val code = c.responseCode
            val stream = if (code in 200..299) c.inputStream else c.errorStream
            val raw = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
            val json = try { JSONObject(raw) } catch (_: Exception) { JSONObject().put("error", raw.take(400)) }
            return code to json
        } finally { c.disconnect() }
    }

    private fun startVoice() {
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "hi-IN")
            putExtra(RecognizerIntent.EXTRA_PROMPT, "AURA ko command dein")
        }
        try { startActivityForResult(intent, speechRequest) }
        catch (_: Exception) { status.text = "Voice input is not available on this device." }
    }

    @Deprecated("Legacy activity result API kept for broad device compatibility")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == speechRequest && resultCode == RESULT_OK) {
            val spoken = data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull().orEmpty()
            prompt.setText(spoken)
            runCommand(spoken)
        }
    }

    private fun runCommand(raw: String) {
        val original = raw.trim()
        val text = original.lowercase(Locale.ROOT)
        if (text.isBlank()) { status.text = "Pehle command boliye ya type kariye."; return }
        if (text in setOf("haan", "yes", "haan padhkar sunao", "padhkar sunao", "read it", "yes read it", "suna do")) {
            val prefs = getSharedPreferences("aura_whatsapp_notifications", MODE_PRIVATE)
            val pending = prefs.getString("pending_message", null)
            if (pending.isNullOrBlank()) { status.text = "Koi naya WhatsApp message padhne ke liye nahi hai."; return }
            prefs.edit().remove("pending_message").remove("pending_sender").apply()
            answer.text = pending
            if (ttsReady) tts?.speak(pending, TextToSpeech.QUEUE_FLUSH, null, "aura_incoming_whatsapp")
            status.text = "WhatsApp message padh raha hoon."
            return
        }
        if (text in setOf("nahi", "no", "mat padho", "not now", "no thanks")) {
            getSharedPreferences("aura_whatsapp_notifications", MODE_PRIVATE).edit().remove("pending_message").remove("pending_sender").apply()
            status.text = "Theek hai, message nahi padhunga."
            return
        }
        val messageMatch = Regex("""(?i)(?:whatsapp|whats\s*app).*?(?:message|msg)\s*[:：-]\s*(.+)$""").find(original)
        if (text in setOf("send", "send it", "please send", "please send it", "bhejo", "bhej do", "haan bhejo", "haan send karo", "haan send kar do")) {
            val draft = pendingWhatsAppMessage
            if (draft.isNullOrBlank()) { status.text = "Koi WhatsApp draft ready nahi hai."; return }
            launchWhatsAppShare(draft)
            return
        }
        if (messageMatch != null) { openWhatsAppDraft(messageMatch.groupValues[1].trim()); return }

        val target = text.removePrefix("please ").removePrefix("open ")
            .removePrefix("kholo ").removePrefix("aura ").removeSuffix(" kholo").removeSuffix(" khol do").trim()
        if (text.contains("search") || text.contains("google par") || text.contains("dhundo") || text.contains(" खोजो")) {
            val query = original.replace(Regex("""(?i).*?(?:search(?: for)?|google par|dhundo|खोजो)\s*"""), "").trim()
            if (query.isNotBlank()) {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/search?q=" + Uri.encode(query))))
                status.text = "Google search open kar diya."
                return
            }
        }
        val apps = mapOf(
            "youtube" to "com.google.android.youtube", "whatsapp" to "com.whatsapp",
            "chrome" to "com.android.chrome", "google" to "com.android.chrome",
            "maps" to "com.google.android.apps.maps", "google maps" to "com.google.android.apps.maps",
            "gmail" to "com.google.android.gm", "camera" to "com.android.camera2",
            "phone" to "com.google.android.dialer"
        )
        val pkg = apps[target]
        if (pkg != null) {
            val launch = packageManager.getLaunchIntentForPackage(pkg)
            if (launch == null) { status.text = "$target installed nahi hai."; return }
            try { startActivity(launch); status.text = "$target open kar diya." }
            catch (_: Exception) { status.text = "$target open nahi ho paya." }
            return
        }
        askAura(original)
    }

    private fun openWhatsAppDraft(message: String) {
        if (message.isBlank()) { status.text = "Message text bhi likhein."; return }
        pendingWhatsAppMessage = message
        status.text = "Message ready hai. Kya main ise WhatsApp par khol doon? Voice button dabakar Please send boliye."
        if (ttsReady) tts?.speak("Message ready hai. Kya main ise WhatsApp par khol doon? Agar haan, to Please send boliye. WhatsApp mein final Send aap khud dabayenge.", TextToSpeech.QUEUE_FLUSH, null, "aura_whatsapp_ready")
    }

    private fun launchWhatsAppShare(message: String) {
        try {
            val share = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_TEXT, message)
                setPackage("com.whatsapp")
            }
            startActivity(share)
            pendingWhatsAppMessage = null
            status.text = "WhatsApp khul gaya. Recipient select karein aur final Send khud dabayein."
        } catch (_: Exception) { status.text = "WhatsApp installed nahi hai ya open nahi hua." }
    }
}