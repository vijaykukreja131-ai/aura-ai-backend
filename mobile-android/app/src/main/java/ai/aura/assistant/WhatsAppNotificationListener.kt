package ai.aura.assistant

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.speech.tts.TextToSpeech
import java.util.Locale

internal object PendingWhatsAppMessage {
    @Volatile var sender: String? = null
    @Volatile var message: String? = null
    fun clear() { sender = null; message = null }
}

class WhatsAppNotificationListener : NotificationListenerService() {
    private var speaker: TextToSpeech? = null
    @Volatile private var ready = false

    override fun onCreate() {
        super.onCreate()
        speaker = TextToSpeech(applicationContext) { result ->
            ready = result == TextToSpeech.SUCCESS
            if (ready) speaker?.language = Locale("hi", "IN")
        }
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        if (sbn.packageName != "com.whatsapp") return
        val extras = sbn.notification.extras ?: return
        val sender = extras.getCharSequence("android.title")?.toString()?.trim().orEmpty()
        val message = (extras.getCharSequence("android.bigText")
            ?: extras.getCharSequence("android.text"))?.toString()?.trim().orEmpty()
        if (sender.isBlank() || message.isBlank()) return

        PendingWhatsAppMessage.sender = sender
        PendingWhatsAppMessage.message = message

        if (ready) {
            speaker?.speak(
                "$sender ka WhatsApp message aaya hai. Kya main padhkar sunaun? AURA app mein voice button dabakar haan boliye.",
                TextToSpeech.QUEUE_FLUSH, null, "aura_whatsapp_notice"
            )
        }
    }

    override fun onDestroy() {
        speaker?.stop()
        speaker?.shutdown()
        speaker = null
        super.onDestroy()
    }
}
