package com.culturalbio.app.util

import android.content.Context
import android.speech.tts.TextToSpeech
import java.util.Locale

/**
 * Thin wrapper around Android's built-in TextToSpeech engine.
 *
 * LIMITATION: Android's system TTS supports English well but generally
 * does NOT have voices for Twi, Ewe, Ga, Dagbani, or Frafra. For English
 * content (generated simulations, UI text) this works out of the box.
 * For translated text, this will currently fall back to reading it with
 * an English voice's best-effort pronunciation, which will sound off.
 *
 * Next step for local-language read-aloud: check whether Khaya AI's
 * developer portal exposes a TTS endpoint (GhanaNLP has published TTS
 * research for Ghanaian languages) and route local-language text through
 * that instead of the Android engine. Swap the implementation here once
 * confirmed — the rest of the app just calls speak()/stop() and won't
 * need to change.
 */
class TextToSpeechHelper(context: Context) {

    private var tts: TextToSpeech? = null
    private var ready = false

    init {
        tts = TextToSpeech(context.applicationContext) { status ->
            ready = status == TextToSpeech.SUCCESS
            if (ready) {
                tts?.language = Locale.US
            }
        }
    }

    fun speak(text: String) {
        if (!ready || text.isBlank()) return
        tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "cultural_bio_utterance")
    }

    fun stop() {
        tts?.stop()
    }

    fun shutdown() {
        tts?.shutdown()
        tts = null
    }
}
