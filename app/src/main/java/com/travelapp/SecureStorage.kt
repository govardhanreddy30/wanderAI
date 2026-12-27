package com.travelapp

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey

object SecureStorage {
    private const val PREF_NAME = "wanderai_secure_prefs"

    private fun getPrefs(context: Context): SharedPreferences {
        return try {
            val masterKey = MasterKey.Builder(context, MasterKey.DEFAULT_MASTER_KEY_ALIAS).build()
            EncryptedSharedPreferences.create(
                context,
                PREF_NAME,
                masterKey,
                EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
                EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
            )
        } catch (e: Exception) {
            context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        }
    }

    fun saveApiKey(context: Context, key: String) {
        getPrefs(context).edit().putString("ai_api_key", key).apply()
    }

    fun getApiKey(context: Context): String {
        return getPrefs(context).getString("ai_api_key", "") ?: ""
    }

    fun saveSettings(context: Context, provider: String, baseUrl: String, model: String) {
        getPrefs(context).edit()
            .putString("llm_provider", provider)
            .putString("ollama_base_url", baseUrl)
            .putString("ollama_model", model)
            .apply()
    }

    fun getProvider(context: Context): String {
        return getPrefs(context).getString("llm_provider", "Cloud") ?: "Cloud"
    }

    fun getOllamaBaseUrl(context: Context): String {
        return getPrefs(context).getString("ollama_base_url", "http://10.0.2.2:11434") ?: "http://10.0.2.2:11434"
    }

    fun getOllamaModel(context: Context): String {
        return getPrefs(context).getString("ollama_model", "llama3.2") ?: "llama3.2"
    }
}
