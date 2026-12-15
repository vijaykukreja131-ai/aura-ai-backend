package ai.aura.assistant

import android.app.Activity
import android.app.AlertDialog
import android.os.Bundle
import android.content.Intent
import android.speech.RecognizerIntent
import android.net.Uri
import android.view.Gravity
import android.view.View
import android.widget.*
import android.graphics.Color
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.io.OutputStreamWriter
import java.util.Locale
import java.util.concurrent.Executors

private const val SB_URL = "https://ijoexggyqgsilokrjlml.supabase.co"
private const val SB_KEY = "sb_publishable_GlrAnc5Cw-1cZMdqtZhOKw_7pfqYrIj"
private const val API_URL = "https://aura-ai-backend-bxsf.onrender.com"

private data class AuraSession(val access: String, val refresh: String)

class MainActivity : Activity() {
    private val worker = Executors.newSingleThreadExecutor()
    @Volatile private var session: AuraSession? = null
    private lateinit var authPanel: LinearLayout
    private lateinit var chatPanel: LinearLayout
    private lateinit var email: EditText
    private lateinit var password: EditText
    private lateinit var prompt: EditText
    private lateinit var answer: TextView
    private lateinit var status: TextView
    private val speechRequest = 101

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        buildUi()
        showSession()
    }

    override fun onDestroy() {
        worker.shutdown()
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
            singleLine = true
            inputType = android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS
        }
        password = EditText(this).apply {
            hint = "Password (minimum 6 characters)"
            singleLine = true
            inputType = android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD
        }
        authPanel.addView(email, params())
        authPanel.addView(password, params())
        authPanel.addView(button("Create account") { auth(true) }, params())
        authPanel.addView(button("Sign in") { auth(false) }, params())
        root.addView(authPanel)

        chatPanel = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        chatPanel.addView(button("Sign out") {
            session = null
            showSession()
        }, params())
        prompt = EditText(this).apply {
            hint = "AURA se kuch bhi poochhein..."
            minLines = 3
            setTextColor(Color.WHITE)
            setHintTextColor(Color.LTGRAY)
        }
        chatPanel.addView(prompt, params())
        chatPanel.addView(button("Ask AURA") { askAura(prompt.text.toString()) }, params())
        chatPanel.addView(button("🎙 Speak to AURA") { startVoice() }, params())
        answer = TextView(this).apply {
            text = "AURA ka jawab yahan dikhega."
            textSize = 16f
            setTextColor(Color.WHITE)
            setPadding(0, 22, 0, 18)
        }
        chatPanel.addView(answer, params())
        root.addView(chatPanel)
        status = TextView(this).apply {
            textSize = 14f
            setTextColor(Color.LTGRAY)
            setPadding(0, 20, 0, 12)
        }
        root.addView(status)
        setContentView(scroll)
    }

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

    private fun askAura(raw: String) {
        val question = raw.trim()
        val current = session
        if (question.isBlank()) { status.text = "Pehle AURA se kuch poochhein."; return }
        if (current == null) { status.text = "Pehle sign in karein."; return }
        status.text = "AURA soch raha hai..."
        answer.text = "AURA is thinking..."
        worker.execute {
            try {
                var active = current
                var result = chat(active, question)
                if (result.first == 401) {
                    active = refresh(active)
                    session = active
                    result = chat(active, question)
                }
                val statusCode = result.first
                runOnUiThread {
                    if (statusCode in 200..299) {
                        answer.text = result.second.optString("reply", "No reply received.")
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
        val messageMatch = Regex("""(?i)(?:whatsapp|whats\s*app).*?(?:message|msg)\s*[:：-]\s*(.+)$""").find(original)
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
        AlertDialog.Builder(this).setTitle("WhatsApp message ready")
            .setMessage("AURA draft kholega. Aap recipient select karke message check aur Send karenge. AURA apne aap message nahi bhejega.")
            .setNegativeButton("Cancel", null)
            .setPositiveButton("Continue") { _, _ ->
                try {
                    val share = Intent(Intent.ACTION_SEND).apply {
                        type = "text/plain"
                        putExtra(Intent.EXTRA_TEXT, message)
                        setPackage("com.whatsapp")
                    }
                    startActivity(share)
                    status.text = "WhatsApp khul gaya. Recipient select karke khud Send dabayein."
                } catch (_: Exception) { status.text = "WhatsApp installed nahi hai ya open nahi hua." }
            }.show()
    }
}
