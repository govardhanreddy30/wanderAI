package com.travelapp

import android.content.Context
import android.util.Log
import com.travelapp.ai.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

interface TripGenerator {
    suspend fun generate(request: TripRequest): Result<Trip>
}

class CloudTripGenerator(private val context: Context) : TripGenerator {
    private val client = OkHttpClient.Builder()
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .build()

    override suspend fun generate(request: TripRequest): Result<Trip> = withContext(Dispatchers.IO) {
        try {
            val userKey = SecureStorage.getApiKey(context)
            val apiKey = if (userKey.isNotBlank()) userKey else BuildConfig.AI_API_KEY
            if (apiKey.isBlank()) {
                return@withContext Result.failure(Exception("Cloud API key is missing. Please add it in Settings or local.properties."))
            }

            val systemPrompt = "You are WanderAI, an expert AI travel guide and personal trip planning assistant. Your job is to generate complete, intelligent, destination-specific, and budget-aware travel itineraries tailored to the user's exact inputs in raw valid JSON format only. Do not include markdown code block backticks. Return ONLY valid JSON matching the required schema."

            val userPrompt = "Plan a detailed trip from ${request.startingLocation} to ${request.destination} from ${request.startDate} to ${request.endDate} for ${request.travelers} traveler(s). Budget: ${request.budget} INR. Travel type: ${request.travelStyle}. Interests: ${request.interests}. Include morning, afternoon, evening schedules, hidden gems, local food with approximate prices in INR, hotel recommendations, transportation, and budget breakdown."

            val payload = JSONObject().apply {
                put("model", "gpt-4o-mini")
                put("messages", JSONArray().apply {
                    put(JSONObject().apply { put("role", "system"); put("content", systemPrompt) })
                    put(JSONObject().apply { put("role", "user"); put("content", userPrompt) })
                })
                put("response_format", JSONObject().apply { put("type", "json_object") })
            }

            val reqBody = payload.toString().toRequestBody("application/json; charset=utf-8".toMediaType())
            val httpRequest = Request.Builder()
                .url("https://api.openai.com/v1/chat/completions")
                .addHeader("Authorization", "Bearer $apiKey")
                .post(reqBody)
                .build()

            val response = client.newCall(httpRequest).execute()
            val bodyStr = response.body?.string()
            if (!response.isSuccessful || bodyStr.isNullOrBlank()) {
                return@withContext Result.failure(Exception("Cloud API error: HTTP ${response.code}"))
            }

            val jsonRes = JSONObject(bodyStr)
            val content = jsonRes.getJSONArray("choices").getJSONObject(0).getJSONObject("message").getString("content")
            parseTripJson(content)
        } catch (e: Exception) {
            Log.e("CloudTripGenerator", "Generation failed", e)
            Result.failure(e)
        }
    }
}

class OllamaTripGenerator(private val context: Context) : TripGenerator {
    private val client = OkHttpClient.Builder()
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(120, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .build()

    suspend fun testConnection(baseUrl: String): Boolean = withContext(Dispatchers.IO) {
        try {
            val cleanUrl = baseUrl.trimEnd('/')
            val request = Request.Builder().url("$cleanUrl/api/tags").get().build()
            val response = client.newCall(request).execute()
            response.isSuccessful
        } catch (e: Exception) {
            false
        }
    }

    override suspend fun generate(request: TripRequest): Result<Trip> = withContext(Dispatchers.IO) {
        try {
            val baseUrl = SecureStorage.getOllamaBaseUrl(context).trimEnd('/')
            val model = SecureStorage.getOllamaModel(context)

            val systemPrompt = "You are WanderAI, an expert AI travel guide and personal trip planning assistant. Your job is to generate complete, intelligent, destination-specific, and budget-aware travel itineraries tailored to the user's exact inputs in raw valid JSON format only. Do not include markdown code block backticks. Return ONLY valid JSON matching the required schema."

            val userPrompt = "Plan a detailed trip from ${request.startingLocation} to ${request.destination} from ${request.startDate} to ${request.endDate} for ${request.travelers} traveler(s). Budget: ${request.budget} INR. Travel type: ${request.travelStyle}. Interests: ${request.interests}. Include morning, afternoon, evening schedules, hidden gems, local food with approximate prices in INR, hotel recommendations, transportation, and budget breakdown."

            val payload = JSONObject().apply {
                put("model", model)
                put("stream", false)
                put("format", "json")
                put("messages", JSONArray().apply {
                    put(JSONObject().apply { put("role", "system"); put("content", systemPrompt) })
                    put(JSONObject().apply { put("role", "user"); put("content", userPrompt) })
                })
            }

            val reqBody = payload.toString().toRequestBody("application/json; charset=utf-8".toMediaType())
            val httpRequest = Request.Builder()
                .url("$baseUrl/api/chat")
                .post(reqBody)
                .build()

            val response = client.newCall(httpRequest).execute()
            val bodyStr = response.body?.string()
            if (!response.isSuccessful || bodyStr.isNullOrBlank()) {
                return@withContext Result.failure(Exception("Ollama server error: HTTP ${response.code}"))
            }

            val jsonRes = JSONObject(bodyStr)
            val content = jsonRes.optJSONObject("message")?.optString("content", "")
                ?: jsonRes.optString("response", "")

            parseTripJson(content)
        } catch (e: Exception) {
            Log.e("OllamaTripGenerator", "Generation failed", e)
            Result.failure(e)
        }
    }
}

fun parseTripJson(rawContent: String): Result<Trip> {
    val cleanJson = rawContent.trim()
        .removePrefix("```json")
        .removePrefix("```")
        .removeSuffix("```")
        .trim()

    try {
        val jsonObj = JSONObject(cleanJson)
        val trip = Trip.fromJSONObject(jsonObj)
        return Result.success(trip)
    } catch (e: Exception) {
        try {
            val firstBrace = cleanJson.indexOf('{')
            val lastBrace = cleanJson.lastIndexOf('}')
            if (firstBrace != -1 && lastBrace != -1 && lastBrace > firstBrace) {
                val subJson = cleanJson.substring(firstBrace, lastBrace + 1)
                val jsonObj = JSONObject(subJson)
                val trip = Trip.fromJSONObject(jsonObj)
                return Result.success(trip)
            }
        } catch (e2: Exception) {
            return Result.failure(Exception("Failed to parse trip JSON response: ${e.message}"))
        }
        return Result.failure(Exception("Failed to parse trip JSON response: ${e.message}"))
    }
}

class TripRepository(private val context: Context) {
    private val cloudGen = CloudTripGenerator(context)
    private val ollamaGen = OllamaTripGenerator(context)

    suspend fun generateTrip(request: TripRequest): Result<Trip> {
        val provider = SecureStorage.getProvider(context)
        val primary = if (provider.equals("Ollama", ignoreCase = true)) ollamaGen else cloudGen
        val secondary = if (provider.equals("Ollama", ignoreCase = true)) cloudGen else ollamaGen

        val primaryResult = primary.generate(request)
        if (primaryResult.isSuccess) {
            return primaryResult
        }

        Log.w("TripRepository", "Primary provider ($provider) failed, trying secondary...", primaryResult.exceptionOrNull())
        val secondaryResult = secondary.generate(request)
        if (secondaryResult.isSuccess) {
            return secondaryResult
        }

        return Result.failure(Exception("All AI providers failed. Primary error: ${primaryResult.exceptionOrNull()?.message}"))
    }
}
