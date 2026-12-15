package ai.aura.assistant

import android.app.Activity
import android.app.AlertDialog
import android.os.Bundle
import android.content.Intent
import android.speech.RecognizerIntent
import android.net.Uri
import android.view.Gravity
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import android.graphics.Color
import java.util.Locale

class MainActivity : Activity() {
    private lateinit var commandInput: EditText
    private lateinit var status: TextView
    private val speechRequest = 101

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        buildScreen()
    }

    private fun buildScreen() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(28, 36, 28, 24)
            setBackgroundColor(Color.rgb(12, 24, 48))
        }
        val title = TextView(this).apply {
            text = "AURA AI"
            textSize = 30f
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
        }
        val subtitle = TextView(this).apply {
            text = "Your voice-controlled personal assistant"
            textSize = 15f
            setTextColor(Color.LTGRAY)
            gravity = Gravity.CENTER
        }
        commandInput = EditText(this).apply {
            hint = "Try: WhatsApp message: Hello Amit"
            textSize = 17f
            setTextColor(Color.WHITE)
            setHintTextColor(Color.LTGRAY)
            setSingleLine(false)
            minLines = 2
        }
        val run = makeButton("Run command") { runCommand(commandInput.text.toString()) }
        val speak = makeButton("🎙 Speak to AURA") { startVoiceInput() }
        status = TextView(this).apply {
            text = "Ready. Try: YouTube kholo, WhatsApp kholo, Google par weather search karo."
            textSize = 15f
            setTextColor(Color.WHITE)
            setPadding(0, 24, 0, 20)
        }
        root.addView(title)
        root.addView(subtitle)
        root.addView(commandInput, matchWrap())
        root.addView(run, matchWrap())
        root.addView(speak, matchWrap())
        root.addView(status, matchWrap())
        setContentView(root)
    }

    private fun matchWrap() = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT
    ).apply { topMargin = 18 }

    private fun makeButton(label: String, action: () -> Unit) = Button(this).apply {
        text = label
        isAllCaps = false
        setOnClickListener { action() }
    }

    private fun startVoiceInput() {
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "hi-IN")
            putExtra(RecognizerIntent.EXTRA_PROMPT, "AURA ko command dein")
        }
        try {
            startActivityForResult(intent, speechRequest)
        } catch (_: Exception) {
            status.text = "Voice input is not available on this device."
        }
    }

    @Deprecated("Legacy activity result API kept for broad device compatibility")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == speechRequest && resultCode == RESULT_OK) {
            val spoken = data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull().orEmpty()
            commandInput.setText(spoken)
            runCommand(spoken)
        }
    }

    private fun runCommand(raw: String) {
        val original = raw.trim()
        val text = original.lowercase(Locale.ROOT)
        if (text.isBlank()) {
            status.text = "Pehle command boliye ya type kariye."
            return
        }

        // WhatsApp message drafting: AURA never sends it automatically.
        val messageMarker = Regex("""(?i)(?:whatsapp|whats\s*app).*?(?:message|msg)\s*[:：-]\s*(.+)$""")
        val messageMatch = messageMarker.find(original)
        if (messageMatch != null) {
            openWhatsAppDraft(messageMatch.groupValues[1].trim())
            return
        }

        val target = text
            .removePrefix("please ").removePrefix("open ")
            .removePrefix("kholo ").removePrefix("aura ")
            .removeSuffix(" kholo").removeSuffix(" khol do").trim()

        if (text.contains("search") || text.contains("google par") || text.contains("dhundo") || text.contains(" खोजो")) {
            val query = original.replace(Regex("""(?i).*?(?:search(?: for)?|google par|dhundo|खोजो)\s*"""), "").trim()
            if (query.isNotBlank()) {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/search?q=" + Uri.encode(query))))
                status.text = "Google search open kar diya."
                return
            }
        }

        val apps = mapOf(
            "youtube" to "com.google.android.youtube",
            "whatsapp" to "com.whatsapp",
            "chrome" to "com.android.chrome",
            "google" to "com.android.chrome",
            "maps" to "com.google.android.apps.maps",
            "google maps" to "com.google.android.apps.maps",
            "gmail" to "com.google.android.gm",
            "camera" to "com.android.camera2",
            "phone" to "com.google.android.dialer"
        )
        val packageName = apps[target]
        if (packageName == null) {
            status.text = "Abhi YouTube, WhatsApp, Chrome, Maps, Gmail, Camera aur Phone open kar sakta hoon. Message draft ke liye: WhatsApp message: Hello Amit"
            return
        }
        val launch = packageManager.getLaunchIntentForPackage(packageName)
        if (launch == null) {
            status.text = "$target installed nahi hai ya is device par available nahi hai."
            return
        }
        try {
            startActivity(launch)
            status.text = "$target open kar diya."
        } catch (_: Exception) {
            status.text = "$target open nahi ho paya."
        }
    }

    private fun openWhatsAppDraft(message: String) {
        if (message.isBlank()) {
            status.text = "Message text bhi likhein. Example: WhatsApp message: Hello Amit"
            return
        }
        AlertDialog.Builder(this)
            .setTitle("WhatsApp message ready")
            .setMessage("AURA WhatsApp mein message draft kholega. Aap khud recipient select karke message check aur Send karenge. AURA message apne aap nahi bhejega.")
            .setNegativeButton("Cancel", null)
            .setPositiveButton("Continue") { _, _ ->
                try {
                    val share = Intent(Intent.ACTION_SEND).apply {
                        type = "text/plain"
                        putExtra(Intent.EXTRA_TEXT, message)
                        setPackage("com.whatsapp")
                    }
                    startActivity(share)
                    status.text = "WhatsApp khul gaya. Recipient select karein aur message check karke khud Send dabayein."
                } catch (_: Exception) {
                    status.text = "WhatsApp installed nahi hai ya open nahi ho paya."
                }
            }
            .show()
    }
}
