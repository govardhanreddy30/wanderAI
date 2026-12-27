package com.travelapp

import com.travelapp.ai.BuildConfig

import android.Manifest
import android.app.AlertDialog
import android.app.DatePickerDialog
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.location.Location
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.InputType
import android.util.Log
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.*
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.widget.NestedScrollView
import com.google.android.gms.auth.api.signin.GoogleSignIn
import com.google.android.gms.auth.api.signin.GoogleSignInClient
import com.google.android.gms.auth.api.signin.GoogleSignInOptions
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.auth.UserProfileChangeRequest
import com.google.firebase.firestore.FirebaseFirestore
import com.bumptech.glide.Glide
import java.text.SimpleDateFormat
import java.util.Date
import java.net.URLEncoder
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.util.Calendar
import java.util.Locale
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

class MainActivity : AppCompatActivity() {

    private val TAG = "WanderAI"
    
    // Internal Production Configurations
    private var BASE_URL = "http://10.0.2.2:3000"
    
    // Firebase and Authentication
    private var auth: FirebaseAuth? = null
    private var db: FirebaseFirestore? = null
    private var isFirebaseAvailable = false
    private lateinit var googleSignInClient: GoogleSignInClient

    // Location & API Config
    private lateinit var fusedLocationClient: FusedLocationProviderClient
    private var currentLat: Double? = null
    private var currentLon: Double? = null
    private var detectedAddress: String = ""
    private var selectedRadiusKm: Int = 5
    private var ollamaHost: String = "http://10.0.2.2:11434"
    private var activeOllamaModel: String = "llama3.2:3b"
    private var detectedOllamaModels = mutableListOf<String>()
    private var llmProviderMode: String = "Ollama" // Ollama, Cloud, Auto
    private var llmApiKey: String = ""

    interface LlmProvider {
        fun chat(systemPrompt: String, userPrompt: String): String
    }

    inner class OllamaLlmProvider(private val host: String, private val model: String) : LlmProvider {
        override fun chat(systemPrompt: String, userPrompt: String): String {
            val payload = JSONObject().apply {
                put("model", model)
                put("stream", false)
                put("format", "json")
                put("messages", JSONArray().apply {
                    put(JSONObject().apply { put("role", "system"); put("content", systemPrompt) })
                    put(JSONObject().apply { put("role", "user"); put("content", userPrompt) })
                })
            }
            val mediaType = "application/json; charset=utf-8".toMediaType()
            val reqBody = payload.toString().toRequestBody(mediaType)
            val request = Request.Builder()
                .url("$host/api/chat")
                .post(reqBody)
                .build()
            val response = okHttpClient.newCall(request).execute()
            val body = response.body?.string()
            if (response.isSuccessful && !body.isNullOrEmpty()) {
                val jsonRes = JSONObject(body)
                return jsonRes.optJSONObject("message")?.optString("content", "")
                    ?: jsonRes.optString("response", "")
            }
            throw Exception("Ollama error: HTTP ${response.code}")
        }
    }

    inner class CloudLlmProvider(private val apiKey: String, private val model: String = "gpt-4o-mini", private val isJsonMode: Boolean = false) : LlmProvider {
        override fun chat(systemPrompt: String, userPrompt: String): String {
            val keyToUse = if (apiKey.isNotBlank()) apiKey else BuildConfig.AI_API_KEY
            if (keyToUse.isBlank()) {
                throw Exception("AI API Key is missing. Please configure in local.properties.")
            }
            val payload = JSONObject().apply {
                put("model", model)
                put("messages", JSONArray().apply {
                    put(JSONObject().apply { put("role", "system"); put("content", systemPrompt) })
                    put(JSONObject().apply { put("role", "user"); put("content", userPrompt) })
                })
                if (isJsonMode) {
                    put("response_format", JSONObject().apply { put("type", "json_object") })
                }
            }
            val mediaType = "application/json; charset=utf-8".toMediaType()
            val reqBody = payload.toString().toRequestBody(mediaType)
            val request = Request.Builder()
                .url("https://api.openai.com/v1/chat/completions")
                .addHeader("Authorization", "Bearer $keyToUse")
                .post(reqBody)
                .build()
            val response = okHttpClient.newCall(request).execute()
            val body = response.body?.string()
            if (response.isSuccessful && !body.isNullOrEmpty()) {
                val jsonRes = JSONObject(body)
                val choices = jsonRes.optJSONArray("choices")
                if (choices != null && choices.length() > 0) {
                    return choices.getJSONObject(0).optJSONObject("message")?.optString("content", "") ?: ""
                }
            }
            val errMsg = try { JSONObject(body ?: "").optJSONObject("error")?.optString("message") } catch (e: Exception) { null }
            throw Exception(errMsg ?: "Cloud API Error: HTTP ${response.code}")
        }
    }

    inner class AutoLlmProvider(private val apiKey: String, private val host: String, private val model: String, private val isJsonMode: Boolean = false) : LlmProvider {
        override fun chat(systemPrompt: String, userPrompt: String): String {
            val keyToUse = if (apiKey.isNotBlank()) apiKey else BuildConfig.AI_API_KEY
            if (keyToUse.isNotBlank()) {
                try {
                    return CloudLlmProvider(keyToUse, "gpt-4o-mini", isJsonMode).chat(systemPrompt, userPrompt)
                } catch (e: Exception) {
                    Log.w(TAG, "Cloud LLM failed, falling back to Ollama", e)
                }
            }
            return OllamaLlmProvider(host, model).chat(systemPrompt, userPrompt)
        }
    }

    private fun getActiveLlmProvider(isJsonMode: Boolean = false): LlmProvider {
        val keyToUse = if (llmApiKey.isNotBlank()) llmApiKey else BuildConfig.AI_API_KEY
        return when (llmProviderMode) {
            "Ollama" -> OllamaLlmProvider(ollamaHost, activeOllamaModel)
            "Cloud" -> CloudLlmProvider(keyToUse, "gpt-4o-mini", isJsonMode)
            else -> AutoLlmProvider(keyToUse, ollamaHost, activeOllamaModel, isJsonMode)
        }
    }

    // OkHttp Client with robust timeouts for Ollama AI generation
    private val okHttpClient = OkHttpClient.Builder()
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(90, TimeUnit.SECONDS)
        .writeTimeout(60, TimeUnit.SECONDS)
        .build()

    // Application Navigation States
    private enum class Screen { AUTH_LOGIN, AUTH_SIGNUP, HOME, EXPLORE, TRIPS, PLANNER, PROFILE, RESULTS, CHAT, EXPENSES }
    private var currentScreen = Screen.AUTH_LOGIN

    private val expensesList = mutableListOf<JSONObject>()

    // Core Form Fields for Local AI Planner
    private var startingLocation = "Chennai"
    private var destination = "Goa"
    private var travelDateStr = "2026-08-20"
    private var travelDays = 3
    private var numberOfTravelers = 1
    private var travelCompanion = "Solo" // Solo, Couple, Friends, Family
    private var budgetPreference = "Moderate" // Budget, Moderate, Premium
    private var customBudget = ""
    private var interestsStr = "Adventure, Nature, Food"
    private var foodPreference = "Local Cuisine"
    private var transportPreference = "Public Transport"
    private var stayPreference = "Hotel"

    // Local AI Connectivity State
    private var isAIServerConnected = false
    private val aiStatusIndicatorId = View.generateViewId()

    // Current Itinerary Data for UI State & Editing
    private var currentItineraryData: JSONObject? = null
    private var chatHistory = mutableListOf<Pair<String, Boolean>>() // Message, isUser

    // Saved Trips Local Cache
    private val savedTripsList = mutableListOf<JSONObject>()

    // Global UI Layout Variables
    private lateinit var contentArea: FrameLayout
    private lateinit var drawerLayoutContainer: FrameLayout
    private lateinit var bottomNavContainer: LinearLayout
    private lateinit var topAppBar: View
    private var isDrawerOpen = false

    // Production Design System Constants (Teal Theme)
    private val COLOR_PRIMARY = "#0D9488"
    private val COLOR_PRIMARY_DARK = "#0F766E"
    private val COLOR_PRIMARY_LIGHT = "#CCFBF1"
    private val COLOR_BACKGROUND = "#F8FAFC"
    private val COLOR_TEXT_MAIN = "#0F172A"
    private val COLOR_TEXT_MUTED = "#64748B"
    private val COLOR_BORDER = "#E2E8F0"
    private val COLOR_ACCENT = "#F59E0B" // Amber for prices/budget
    private val COLOR_HIDDEN_GEM = "#8B5CF6" // Purple for hidden gems

    // Location Permission Launcher
    private val locationPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { permissions ->
        val fineGranted = permissions[Manifest.permission.ACCESS_FINE_LOCATION] ?: false
        val coarseGranted = permissions[Manifest.permission.ACCESS_COARSE_LOCATION] ?: false
        if (fineGranted || coarseGranted) {
            fetchDeviceLocation()
        } else {
            showToast("Location permission denied. You can still enter your starting location manually.")
        }
    }

    // Google Sign-In Result Launcher
    private val googleSignInLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        if (result.resultCode == RESULT_OK) {
            try {
                val task = GoogleSignIn.getSignedInAccountFromIntent(result.data)
                val account = task.getResult(ApiException::class.java)!!
                if (isFirebaseAvailable && auth != null) {
                    firebaseAuthWithGoogle(account.idToken!!)
                } else {
                    showToast("Firebase unavailable. Logged in locally.")
                    navigateTo(Screen.HOME)
                }
            } catch (e: ApiException) {
                showToast("Google sign in failed: ${e.message}")
            } catch (e: ClassCastException) {
                Log.e(TAG, "ClassCastException during Google Sign-In (bundle type mismatch)", e)
                showToast("Sign-in compatibility error. Logged in locally.")
                navigateTo(Screen.HOME)
            } catch (e: Exception) {
                Log.e(TAG, "Google sign in error", e)
                showToast("Google sign in error: ${e.message}. Logged in locally.")
                navigateTo(Screen.HOME)
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        var restoredState = savedInstanceState
        try {
            // Validate savedInstanceState bundle keys if any type mismatch exists
            restoredState?.let { bundle ->
                for (key in bundle.keySet()) {
                    try {
                        bundle.get(key)
                    } catch (e: ClassCastException) {
                        bundle.remove(key)
                    } catch (e: Exception) {
                        // ignore
                    }
                }
            }
        } catch (e: Exception) {
            restoredState = null
        }
        
        super.onCreate(restoredState)
        supportActionBar?.hide()

        try {
            FirebaseApp.initializeApp(this)
            auth = FirebaseAuth.getInstance()
            db = FirebaseFirestore.getInstance()
            isFirebaseAvailable = true
            Log.d(TAG, "Firebase initialized successfully via google-services.json. Cloud services active.")
        } catch (e: Exception) {
            Log.e(TAG, "Firebase initialization failed.", e)
            isFirebaseAvailable = false
        }

        try {
            val gso = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                .requestIdToken("1008579815806-90qu90io71474g5b4r81srfim9683hjr.apps.googleusercontent.com")
                .requestEmail()
                .build()
            googleSignInClient = GoogleSignIn.getClient(this, gso)
        } catch (e: Exception) {
            Log.e(TAG, "Google Services configuration error", e)
        }

        fusedLocationClient = LocationServices.getFusedLocationProviderClient(this)

        loadSavedData()
        setupMockData()
        startAIServerMonitoring()

        val windowFrame = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
            setBackgroundColor(Color.parseColor(COLOR_BACKGROUND))
        }

        topAppBar = createTopAppBar()
        windowFrame.addView(topAppBar)

        contentArea = FrameLayout(this).apply {
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f)
        }
        windowFrame.addView(contentArea)

        bottomNavContainer = createBottomNavigationBar()
        windowFrame.addView(bottomNavContainer)

        drawerLayoutContainer = FrameLayout(this).apply {
            layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
            addView(windowFrame)
        }

        setContentView(drawerLayoutContainer)

        if (isFirebaseAvailable && auth?.currentUser != null) {
            navigateTo(Screen.HOME)
        } else {
            navigateTo(Screen.AUTH_LOGIN)
        }
    }

    private fun getUserId(): String {
        return auth?.currentUser?.uid ?: "local_user"
    }

    private fun loadSavedData() {
        val uid = getUserId()
        val prefs = getSharedPreferences("WanderAIPrefs", Context.MODE_PRIVATE)
        val savedTripsJson = prefs.getString("saved_trips_$uid", prefs.getString("saved_trips", "[]"))
        try {
            val arr = JSONArray(savedTripsJson)
            savedTripsList.clear()
            for (i in 0 until arr.length()) {
                savedTripsList.add(arr.getJSONObject(i))
            }
        } catch (e: Exception) { }

        // Fetch from Cloud Firestore if available
        if (isFirebaseAvailable && db != null && uid != "local_user") {
            db!!.collection("users").document(uid).collection("savedTrips").get()
                .addOnSuccessListener { documents ->
                    if (documents != null && !documents.isEmpty) {
                        savedTripsList.clear()
                        val newArr = JSONArray()
                        for (doc in documents) {
                            val itineraryStr = doc.getString("itinerary")
                            if (!itineraryStr.isNullOrEmpty()) {
                                try {
                                    val obj = JSONObject(itineraryStr)
                                    savedTripsList.add(obj)
                                    newArr.put(obj)
                                } catch (e: Exception) {}
                            }
                        }
                        prefs.edit().putString("saved_trips_$uid", newArr.toString()).apply()
                    }
                }
        }
        
        val expensesJson = prefs.getString("expenses_$uid", "[]")
        try {
            val arr = JSONArray(expensesJson)
            expensesList.clear()
            for (i in 0 until arr.length()) {
                expensesList.add(arr.getJSONObject(i))
            }
        } catch (e: Exception) {}

        if (isFirebaseAvailable && db != null && uid != "local_user") {
            db!!.collection("users").document(uid).collection("expenses").get()
                .addOnSuccessListener { documents ->
                    if (documents != null && !documents.isEmpty) {
                        expensesList.clear()
                        val newArr = JSONArray()
                        for (doc in documents) {
                            val amount = doc.getDouble("amount") ?: 0.0
                            val cat = doc.getString("category") ?: "Food"
                            val desc = doc.getString("description") ?: ""
                            val obj = JSONObject().apply {
                                put("amount", amount)
                                put("category", cat)
                                put("description", desc)
                                put("date", doc.getString("createdAt") ?: "")
                            }
                            expensesList.add(obj)
                            newArr.put(obj)
                        }
                        prefs.edit().putString("expenses_$uid", newArr.toString()).apply()
                    }
                }
        }

        val currentItineraryJson = prefs.getString("current_itinerary_$uid", prefs.getString("current_itinerary", null))
        if (currentItineraryJson != null) {
            try {
                currentItineraryData = JSONObject(currentItineraryJson)
            } catch (e: Exception) { }
        }

        ollamaHost = prefs.getString("ollama_host", "http://10.0.2.2:11434") ?: "http://10.0.2.2:11434"
        activeOllamaModel = prefs.getString("ollama_model", "llama3.2:3b") ?: "llama3.2:3b"
        selectedRadiusKm = prefs.getInt("selected_radius_km", 5)
        llmProviderMode = prefs.getString("llm_provider_mode", "Ollama") ?: "Ollama"
        llmApiKey = prefs.getString("llm_api_key", "") ?: ""
    }

    private fun savePersistentData() {
        val uid = getUserId()
        val prefs = getSharedPreferences("WanderAIPrefs", Context.MODE_PRIVATE)
        val editor = prefs.edit()
        val arr = JSONArray()
        savedTripsList.forEach { arr.put(it) }
        editor.putString("saved_trips_$uid", arr.toString())
        if (currentItineraryData != null) {
            editor.putString("current_itinerary_$uid", currentItineraryData.toString())
        }
        editor.putString("ollama_host", ollamaHost)
        editor.putString("ollama_model", activeOllamaModel)
        editor.putInt("selected_radius_km", selectedRadiusKm)
        editor.putString("llm_provider_mode", llmProviderMode)
        editor.putString("llm_api_key", llmApiKey)
        editor.apply()

        // Sync to Cloud Firestore if Firebase is available
        if (isFirebaseAvailable && db != null && uid != "local_user") {
            savedTripsList.forEach { trip ->
                val tripId = trip.optString("id", System.currentTimeMillis().toString())
                val tripMap = hashMapOf(
                    "tripId" to tripId,
                    "userId" to uid,
                    "destination" to trip.optString("destination"),
                    "numberOfDays" to trip.optInt("days", 3),
                    "budget" to trip.optString("budget", "Moderate"),
                    "itinerary" to trip.toString(),
                    "createdAt" to SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.getDefault()).format(Date())
                )
                db!!.collection("users").document(uid).collection("savedTrips").document(tripId).set(tripMap)
            }
        }
    }

    // --- LOCATION DETECTION & REVERSE GEOCODING ---

    private fun requestLocationAndUpdateUI(onLocationFound: ((String) -> Unit)? = null) {
        val fine = ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION)
        val coarse = ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION)

        if (fine != PackageManager.PERMISSION_GRANTED && coarse != PackageManager.PERMISSION_GRANTED) {
            locationPermissionLauncher.launch(
                arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)
            )
        } else {
            fetchDeviceLocation(onLocationFound)
        }
    }

    private fun fetchDeviceLocation(onLocationFound: ((String) -> Unit)? = null) {
        try {
            showToast("Detecting GPS location...")
            fusedLocationClient.getCurrentLocation(Priority.PRIORITY_HIGH_ACCURACY, null)
                .addOnSuccessListener { location: Location? ->
                    if (location != null) {
                        currentLat = location.latitude
                        currentLon = location.longitude
                        Log.d(TAG, "GPS Location: $currentLat, $currentLon")
                        performReverseGeocoding(location.latitude, location.longitude, onLocationFound)
                    } else {
                        fusedLocationClient.lastLocation.addOnSuccessListener { lastLoc ->
                            if (lastLoc != null) {
                                currentLat = lastLoc.latitude
                                currentLon = lastLoc.longitude
                                performReverseGeocoding(lastLoc.latitude, lastLoc.longitude, onLocationFound)
                            } else {
                                showToast("GPS location unavailable. Check location settings.")
                            }
                        }
                    }
                }
                .addOnFailureListener { e ->
                    showToast("Location Error: ${e.message}")
                }
        } catch (e: SecurityException) {
            showToast("Location permission required.")
        }
    }

    private fun performReverseGeocoding(lat: Double, lon: Double, onLocationFound: ((String) -> Unit)? = null) {
        Thread {
            try {
                val url = "https://nominatim.openstreetmap.org/reverse?lat=$lat&lon=$lon&format=json"
                val request = Request.Builder()
                    .url(url)
                    .header("User-Agent", "WanderAI-AndroidApp/1.0 (contact@wanderai.app)")
                    .build()

                val response = okHttpClient.newCall(request).execute()
                val body = response.body?.string()
                if (response.isSuccessful && !body.isNullOrEmpty()) {
                    val json = JSONObject(body)
                    val addrObj = json.optJSONObject("address")
                    val city = addrObj?.optString("city")
                        ?: addrObj?.optString("town")
                        ?: addrObj?.optString("village")
                        ?: addrObj?.optString("county")
                        ?: json.optString("display_name").split(",").firstOrNull()
                        ?: "Current Location"

                    detectedAddress = city
                    startingLocation = city

                    Handler(Looper.getMainLooper()).post {
                        showToast("📍 Current Location: $city")
                        onLocationFound?.invoke(city)
                    }
                } else {
                    val fallback = String.format(Locale.US, "%.4f, %.4f", lat, lon)
                    detectedAddress = fallback
                    startingLocation = fallback
                    Handler(Looper.getMainLooper()).post {
                        onLocationFound?.invoke(fallback)
                    }
                }
            } catch (e: Exception) {
                Log.e(TAG, "Reverse geocoding error", e)
                val fallback = String.format(Locale.US, "%.4f, %.4f", lat, lon)
                detectedAddress = fallback
                startingLocation = fallback
                Handler(Looper.getMainLooper()).post {
                    onLocationFound?.invoke(fallback)
                }
            }
        }.start()
    }

    // --- NEARBY PLACES API (OPENSTREETMAP OVERPASS & OSRM) ---

    private fun fetchNearbyPlaces(lat: Double, lon: Double, radiusKm: Int, callback: (JSONArray) -> Unit) {
        Thread {
            val radiusMeters = radiusKm * 1000
            val overpassQuery = """
                [out:json][timeout:25];
                (
                  node["tourism"](around:$radiusMeters,$lat,$lon);
                  node["amenity"~"restaurant|hotel|cafe|fast_food"](around:$radiusMeters,$lat,$lon);
                  node["historic"](around:$radiusMeters,$lat,$lon);
                  node["leisure"](around:$radiusMeters,$lat,$lon);
                );
                out body 30;
            """.trimIndent()

            try {
                val mediaType = "application/x-www-form-urlencoded".toMediaType()
                val reqBody = "data=${Uri.encode(overpassQuery)}".toRequestBody(mediaType)
                val request = Request.Builder()
                    .url("https://overpass-api.de/api/interpreter")
                    .post(reqBody)
                    .build()

                val response = okHttpClient.newCall(request).execute()
                val body = response.body?.string()
                val placesArr = JSONArray()

                if (response.isSuccessful && !body.isNullOrEmpty()) {
                    val json = JSONObject(body)
                    val elements = json.optJSONArray("elements")
                    if (elements != null) {
                        for (i in 0 until elements.length()) {
                            val elem = elements.getJSONObject(i)
                            val tags = elem.optJSONObject("tags") ?: continue
                            val name = tags.optString("name", "")
                            if (name.isEmpty()) continue

                            val category = tags.optString("tourism", tags.optString("amenity", tags.optString("historic", tags.optString("leisure", "Attraction"))))
                            val pLat = elem.optDouble("lat", lat)
                            val pLon = elem.optDouble("lon", lon)
                            val distKm = calculateDistance(lat, lon, pLat, pLon)

                            val placeObj = JSONObject().apply {
                                put("name", name)
                                put("category", category.replace("_", " ").replaceFirstChar { if (it.isLowerCase()) it.titlecase(Locale.getDefault()) else it.toString() })
                                put("latitude", pLat)
                                put("longitude", pLon)
                                put("distance", String.format(Locale.US, "%.1f km", distKm))
                                put("website", tags.optString("website", tags.optString("contact:website", "")))
                                put("address", tags.optString("addr:street", tags.optString("addr:city", "")))
                            }
                            placesArr.put(placeObj)
                        }
                    }
                }
                callback(placesArr)
            } catch (e: Exception) {
                Log.e(TAG, "Overpass API fetch error", e)
                callback(JSONArray())
            }
        }.start()
    }

    private fun calculateDistance(lat1: Double, lon1: Double, lat2: Double, lon2: Double): Double {
        val r = 6371.0
        val dLat = Math.toRadians(lat2 - lat1)
        val dLon = Math.toRadians(lon2 - lon1)
        val a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) *
                Math.sin(dLon / 2) * Math.sin(dLon / 2)
        val c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
        return r * c
    }

    // --- OLLAMA AI MONITORING & AUTO-DETECTION ---

    private fun startAIServerMonitoring() {
        val handler = Handler(Looper.getMainLooper())
        handler.post(object : Runnable {
            override fun run() {
                checkAIServerStatus()
                handler.postDelayed(this, 15000)
            }
        })
    }

    private fun detectAndSelectOllamaModel(callback: (Boolean, String, List<String>) -> Unit) {
        Thread {
            try {
                val request = Request.Builder()
                    .url("$ollamaHost/api/tags")
                    .get()
                    .build()

                val response = okHttpClient.newCall(request).execute()
                val body = response.body?.string()

                if (response.isSuccessful && !body.isNullOrEmpty()) {
                    val json = JSONObject(body)
                    val modelsArr = json.optJSONArray("models")
                    val modelNames = mutableListOf<String>()

                    if (modelsArr != null) {
                        for (i in 0 until modelsArr.length()) {
                            val m = modelsArr.getJSONObject(i)
                            val name = m.optString("name", "")
                            if (name.isNotEmpty()) modelNames.add(name)
                        }
                    }

                    detectedOllamaModels = modelNames

                    val preferred = listOf("qwen3:8b", "llama3.1:8b", "qwen2.5:7b", "llama3.2:3b", "llama3.2", "llama3", "qwen2.5", "qwen2")
                    val selected = modelNames.firstOrNull { name -> preferred.any { pref -> name.contains(pref, ignoreCase = true) } }
                        ?: modelNames.firstOrNull() ?: activeOllamaModel

                    activeOllamaModel = selected
                    savePersistentData()
                    callback(true, selected, modelNames)
                } else {
                    callback(false, activeOllamaModel, emptyList())
                }
            } catch (e: Exception) {
                Log.e(TAG, "Ollama model detection error", e)
                callback(false, activeOllamaModel, emptyList())
            }
        }.start()
    }

    private fun checkAIServerStatus() {
        detectAndSelectOllamaModel { success, _, _ ->
            isAIServerConnected = success
            Handler(Looper.getMainLooper()).post { updateUIStatusIndicator() }
        }
    }

    private fun updateUIStatusIndicator() {
        val indicator = topAppBar.findViewById<TextView>(aiStatusIndicatorId) ?: return
        if (isAIServerConnected) {
            indicator.text = "● AI Online ($activeOllamaModel)"
            indicator.setTextColor(Color.parseColor("#34D399"))
            (indicator.background as? GradientDrawable)?.setColor(Color.parseColor("#064E3B"))
        } else {
            indicator.text = "● AI Offline"
            indicator.setTextColor(Color.parseColor("#F87171"))
            (indicator.background as? GradientDrawable)?.setColor(Color.parseColor("#450A0A"))
        }
    }

    private fun setupMockData() {
        if (savedTripsList.isEmpty()) {
            savedTripsList.add(JSONObject().apply {
                put("destination", "Goa")
                put("startLocation", "Chennai")
                put("date", "2026-08-20")
                put("days", 3)
            })
        }
    }

    private fun createTopAppBar(): View {
        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, toPx(56))
            setBackgroundColor(Color.parseColor(COLOR_PRIMARY_DARK))
            gravity = Gravity.CENTER_VERTICAL
            setPadding(toPx(16), 0, toPx(16), 0)
            elevation = toPx(4).toFloat()
        }

        val btnHamburger = TextView(this).apply {
            text = "☰"
            textSize = 24f
            setTextColor(Color.WHITE)
            setPadding(0, 0, toPx(16), 0)
            isClickable = true
            setOnClickListener { toggleNavigationDrawerMenu() }
        }
        bar.addView(btnHamburger)

        val appTitle = TextView(this).apply {
            text = "WanderAI"
            textSize = 20f
            setTextColor(Color.WHITE)
            typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        bar.addView(appTitle)
        return bar
    }

    private fun createBottomNavigationBar(): LinearLayout {
        val nav = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, toPx(60))
            setBackgroundColor(Color.WHITE)
            elevation = toPx(8).toFloat()
            background = GradientDrawable().apply {
                setStroke(toPx(1), Color.parseColor(COLOR_BORDER))
            }
        }

        val items = listOf(
            Triple("🏠 Home", Screen.HOME, "Home"),
            Triple("🌍 Explore", Screen.EXPLORE, "Explore"),
            Triple("🎒 Trips", Screen.TRIPS, "Trips"),
            Triple("💬 AI Bot", Screen.CHAT, "Chat"),
            Triple("👤 Me", Screen.PROFILE, "Profile")
        )

        items.forEach { item ->
            val layout = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.CENTER
                layoutParams = LinearLayout.LayoutParams(0, -1, 1f)
                isClickable = true
                setOnClickListener { navigateTo(item.second) }
                
                addView(TextView(this@MainActivity).apply {
                    text = item.first.split(" ")[0]
                    textSize = 18f
                    gravity = Gravity.CENTER
                })
                addView(TextView(this@MainActivity).apply {
                    text = item.third
                    textSize = 10f
                    setTextColor(Color.parseColor(COLOR_TEXT_MUTED))
                    gravity = Gravity.CENTER
                })
            }
            nav.addView(layout)
        }
        return nav
    }

    private fun navigateTo(screen: Screen) {
        currentScreen = screen
        contentArea.removeAllViews()
        
        val view = when (screen) {
            Screen.AUTH_LOGIN -> buildLoginScreenLayout()
            Screen.AUTH_SIGNUP -> buildSignUpScreenLayout()
            Screen.HOME -> buildHomeScreenLayout()
            Screen.EXPLORE -> buildExploreScreenLayout()
            Screen.TRIPS -> buildTripsScreenLayout()
            Screen.PLANNER -> buildPlannerFormLayout()
            Screen.RESULTS -> buildItineraryResultLayout()
            Screen.PROFILE -> buildProfileScreenLayout()
            Screen.CHAT -> buildChatScreenLayout()
            Screen.EXPENSES -> buildExpenseTrackerScreenLayout()
        }
        
        contentArea.addView(view)
        bottomNavContainer.visibility = if (screen.name.startsWith("AUTH")) View.GONE else View.VISIBLE
        topAppBar.visibility = if (screen.name.startsWith("AUTH")) View.GONE else View.VISIBLE
    }

    // --- AUTHENTICATION SCREENS ---

    private fun buildLoginScreenLayout(): View {
        val scroller = NestedScrollView(this).apply { isFillViewport = true }
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(toPx(32), toPx(24), toPx(32), toPx(24))
        }

        layout.addView(TextView(this).apply {
            text = "WanderAI"
            textSize = 32f
            setTextColor(Color.parseColor(COLOR_PRIMARY))
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, toPx(8))
        })
        layout.addView(TextView(this).apply {
            text = "Welcome Back"
            textSize = 24f
            setTextColor(Color.parseColor(COLOR_TEXT_MAIN))
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, toPx(4))
        })
        layout.addView(TextView(this).apply {
            text = "Sign in to plan your next adventure"
            textSize = 14f
            setTextColor(Color.parseColor(COLOR_TEXT_MUTED))
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, toPx(36))
        })

        val etEmail = createRoundedEditText("Email Address")
        layout.addView(etEmail)

        val passLayout = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, 0, 0, toPx(8)) }
            background = GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = toPx(12).toFloat()
                setStroke(toPx(1), Color.parseColor(COLOR_BORDER))
            }
            setPadding(toPx(16), toPx(4), toPx(16), toPx(4))
            gravity = Gravity.CENTER_VERTICAL
        }
        val etPass = EditText(this).apply {
            hint = "Password"
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
            background = null
            layoutParams = LinearLayout.LayoutParams(0, -2, 1f)
            textSize = 15f
            setPadding(0, toPx(12), 0, toPx(12))
        }
        passLayout.addView(etPass)
        val tvShowPass = TextView(this).apply {
            text = "Show"
            setTextColor(Color.parseColor(COLOR_PRIMARY))
            typeface = Typeface.DEFAULT_BOLD
            setPadding(toPx(8), 0, 0, 0)
            isClickable = true
            setOnClickListener {
                if (etPass.inputType == (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD)) {
                    etPass.inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD
                    text = "Hide"
                } else {
                    etPass.inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
                    text = "Show"
                }
                etPass.setSelection(etPass.text.length)
            }
        }
        passLayout.addView(tvShowPass)
        layout.addView(passLayout)

        val tvForgot = TextView(this).apply {
            text = "Forgot Password?"
            textSize = 13f
            setTextColor(Color.parseColor(COLOR_PRIMARY))
            setPadding(0, 0, 0, toPx(24))
            gravity = Gravity.END
            layoutParams = LinearLayout.LayoutParams(-1, -2)
            setOnClickListener {
                val emailStr = etEmail.text.toString().trim()
                if (emailStr.isEmpty() || !android.util.Patterns.EMAIL_ADDRESS.matcher(emailStr).matches()) {
                    showToast("Please enter your valid email address above first.")
                } else if (isFirebaseAvailable && auth != null) {
                    auth!!.sendPasswordResetEmail(emailStr).addOnCompleteListener { task ->
                        if (task.isSuccessful) {
                            showToast("Password reset email sent to $emailStr")
                        } else {
                            showToast("Failed to send reset email: ${task.exception?.message}")
                        }
                    }
                } else {
                    showToast("Password reset available in online mode.")
                }
            }
        }
        layout.addView(tvForgot)

        val btnLogin = createPrimaryButton("SIGN IN") {
            val email = etEmail.text.toString().trim()
            val pass = etPass.text.toString().trim()
            if (email.isEmpty()) {
                showToast("Please enter email address")
                return@createPrimaryButton
            }
            if (pass.length < 6) {
                showToast("Password must be at least 6 characters")
                return@createPrimaryButton
            }
            if (isFirebaseAvailable && auth != null) {
                auth!!.signInWithEmailAndPassword(email, pass).addOnCompleteListener { task ->
                    if (task.isSuccessful) {
                        showToast("Signed in successfully!")
                        navigateTo(Screen.HOME)
                    } else {
                        showToast("Login failed: ${task.exception?.message}")
                    }
                }
            } else {
                navigateTo(Screen.HOME)
            }
        }
        layout.addView(btnLogin)

        val btnGuest = createSecondaryButton("CONTINUE AS GUEST") { navigateTo(Screen.HOME) }
        layout.addView(btnGuest)

        val tvSignUpPrompt = TextView(this).apply {
            text = "Don't have an account? Sign Up"
            textSize = 14f
            setTextColor(Color.parseColor(COLOR_PRIMARY))
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            setPadding(0, toPx(24), 0, 0)
            setOnClickListener { navigateTo(Screen.AUTH_SIGNUP) }
        }
        layout.addView(tvSignUpPrompt)

        scroller.addView(layout)
        return scroller
    }

    private fun buildSignUpScreenLayout(): View {
        val scroller = NestedScrollView(this).apply { isFillViewport = true }
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(toPx(32), toPx(24), toPx(32), toPx(24))
        }

        layout.addView(TextView(this).apply {
            text = "Create Account"
            textSize = 28f
            setTextColor(Color.parseColor(COLOR_TEXT_MAIN))
            typeface = Typeface.DEFAULT_BOLD
            setPadding(0, 0, 0, toPx(24))
        })

        val etName = createRoundedEditText("Full Name")
        layout.addView(etName)
        val etEmail = createRoundedEditText("Email Address")
        layout.addView(etEmail)
        val etPhone = createRoundedEditText("Mobile Number").apply {
            inputType = InputType.TYPE_CLASS_PHONE
        }
        layout.addView(etPhone)

        val passLayout = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, 0, 0, toPx(16)) }
            background = GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = toPx(12).toFloat()
                setStroke(toPx(1), Color.parseColor(COLOR_BORDER))
            }
            setPadding(toPx(16), toPx(4), toPx(16), toPx(4))
            gravity = Gravity.CENTER_VERTICAL
        }
        val etPass = EditText(this).apply {
            hint = "Password (min 6 chars)"
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
            background = null
            layoutParams = LinearLayout.LayoutParams(0, -2, 1f)
            textSize = 15f
            setPadding(0, toPx(12), 0, toPx(12))
        }
        passLayout.addView(etPass)
        val tvShowPass = TextView(this).apply {
            text = "Show"
            setTextColor(Color.parseColor(COLOR_PRIMARY))
            typeface = Typeface.DEFAULT_BOLD
            setPadding(toPx(8), 0, 0, 0)
            isClickable = true
            setOnClickListener {
                if (etPass.inputType == (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD)) {
                    etPass.inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD
                    text = "Hide"
                } else {
                    etPass.inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
                    text = "Show"
                }
                etPass.setSelection(etPass.text.length)
            }
        }
        passLayout.addView(tvShowPass)
        layout.addView(passLayout)

        val confirmPassLayout = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, 0, 0, toPx(24)) }
            background = GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = toPx(12).toFloat()
                setStroke(toPx(1), Color.parseColor(COLOR_BORDER))
            }
            setPadding(toPx(16), toPx(4), toPx(16), toPx(4))
            gravity = Gravity.CENTER_VERTICAL
        }
        val etConfirmPass = EditText(this).apply {
            hint = "Confirm Password"
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
            background = null
            layoutParams = LinearLayout.LayoutParams(0, -2, 1f)
            textSize = 15f
            setPadding(0, toPx(12), 0, toPx(12))
        }
        confirmPassLayout.addView(etConfirmPass)
        val tvShowConfirmPass = TextView(this).apply {
            text = "Show"
            setTextColor(Color.parseColor(COLOR_PRIMARY))
            typeface = Typeface.DEFAULT_BOLD
            setPadding(toPx(8), 0, 0, 0)
            isClickable = true
            setOnClickListener {
                if (etConfirmPass.inputType == (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD)) {
                    etConfirmPass.inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD
                    text = "Hide"
                } else {
                    etConfirmPass.inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
                    text = "Show"
                }
                etConfirmPass.setSelection(etConfirmPass.text.length)
            }
        }
        confirmPassLayout.addView(tvShowConfirmPass)
        layout.addView(confirmPassLayout)

        val btnSignup = createPrimaryButton("CREATE ACCOUNT") {
            val name = etName.text.toString().trim()
            val email = etEmail.text.toString().trim()
            val mobile = etPhone.text.toString().trim()
            val pass = etPass.text.toString().trim()
            val confirmPass = etConfirmPass.text.toString().trim()

            if (name.isEmpty()) {
                showToast("Please enter your full name")
                return@createPrimaryButton
            }
            if (email.isEmpty() || !android.util.Patterns.EMAIL_ADDRESS.matcher(email).matches()) {
                showToast("Please enter a valid email address")
                return@createPrimaryButton
            }
            if (mobile.isEmpty() || mobile.length < 10) {
                showToast("Please enter a valid mobile number (min 10 digits)")
                return@createPrimaryButton
            }
            if (pass.length < 6) {
                showToast("Password must be at least 6 characters")
                return@createPrimaryButton
            }
            if (pass != confirmPass) {
                showToast("Passwords do not match")
                return@createPrimaryButton
            }

            if (isFirebaseAvailable && auth != null) {
                auth!!.createUserWithEmailAndPassword(email, pass).addOnCompleteListener { task ->
                    if (task.isSuccessful) {
                        val firebaseUser = auth!!.currentUser
                        firebaseUser?.updateProfile(UserProfileChangeRequest.Builder().setDisplayName(name).build())
                            ?.addOnCompleteListener {
                                val uid = firebaseUser.uid
                                val createdAt = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.getDefault()).format(Date())
                                val userMap = hashMapOf(
                                    "fullName" to name,
                                    "email" to email,
                                    "mobile" to mobile,
                                    "createdAt" to createdAt
                                )
                                db?.collection("users")?.document(uid)?.set(userMap)

                                val prefs = getSharedPreferences("WanderAIPrefs", Context.MODE_PRIVATE)
                                prefs.edit().putString("profile_name_$uid", name)
                                    .putString("profile_email_$uid", email)
                                    .putString("profile_mobile_$uid", mobile)
                                    .putString("profile_created_$uid", createdAt)
                                    .apply()

                                showToast("Account created successfully!")
                                navigateTo(Screen.HOME)
                            }
                    } else {
                        showToast("Registration failed: ${task.exception?.message}")
                    }
                }
            } else {
                showToast("Account created locally!")
                navigateTo(Screen.HOME)
            }
        }
        layout.addView(btnSignup)

        val tvLoginPrompt = TextView(this).apply {
            text = "Already have an account? Sign In"
            textSize = 14f
            setTextColor(Color.parseColor(COLOR_PRIMARY))
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            setPadding(0, toPx(24), 0, 0)
            setOnClickListener { navigateTo(Screen.AUTH_LOGIN) }
        }
        layout.addView(tvLoginPrompt)

        scroller.addView(layout)
        return scroller
    }

    // --- MAIN APP SCREENS ---

    private fun buildHomeScreenLayout(): View {
        val scroller = NestedScrollView(this).apply { isFillViewport = true }
        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(toPx(16), toPx(16), toPx(16), toPx(24))
        }

        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, 0, 0, toPx(20))
        }
        
        val prefs = getSharedPreferences("WanderAIPrefs", Context.MODE_PRIVATE)
        val uid = getUserId()
        val fullName = auth?.currentUser?.displayName ?: prefs.getString("profile_name_$uid", "Explorer") ?: "Explorer"
        val firstName = fullName.split(" ").firstOrNull() ?: fullName

        val userGreeting = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, -2, 1f)
            addView(TextView(this@MainActivity).apply { text = "Hello, $firstName!"; textSize = 24f; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.parseColor(COLOR_TEXT_MAIN)) })
            addView(TextView(this@MainActivity).apply { text = "Where would you like to explore today?"; textSize = 14f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)) })
        }
        header.addView(userGreeting)
        
        val avatar = createCircularIcon(firstName.take(1).uppercase(), COLOR_PRIMARY_LIGHT, Color.parseColor(COLOR_PRIMARY), toPx(48)).apply {
            isClickable = true
            setOnClickListener { navigateTo(Screen.PROFILE) }
        }
        header.addView(avatar)
        container.addView(header)

        // Search or Destination Discovery Bar
        val searchBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(toPx(16), toPx(12), toPx(16), toPx(12))
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#F1F5F9"))
                cornerRadius = toPx(16).toFloat()
                setStroke(toPx(1), Color.parseColor(COLOR_BORDER))
            }
            gravity = Gravity.CENTER_VERTICAL
            layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, 0, 0, toPx(20)) }
            setOnClickListener { navigateTo(Screen.EXPLORE) }
            
            addView(TextView(this@MainActivity).apply { text = "🔍"; textSize = 16f; setPadding(0, 0, toPx(12), 0) })
            addView(TextView(this@MainActivity).apply { text = "Search destinations, hotels, experiences..."; textSize = 14f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)) })
        }
        container.addView(searchBar)

        val quickActions = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, 0, 0, toPx(24))
            
            val action1 = createActionCard("⚡ Quick Plan", "Start a new trip", "#0D9488") { navigateTo(Screen.PLANNER) }
            val action2 = createActionCard("🤖 AI Assistant", "Ask travel questions", "#8B5CF6") { navigateTo(Screen.CHAT) }
            
            addView(action1)
            addView(View(this@MainActivity).apply { layoutParams = LinearLayout.LayoutParams(toPx(12), 1) })
            addView(action2)
        }
        container.addView(quickActions)

        container.addView(TextView(this).apply { text = "Popular Destinations"; textSize = 18f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, 0, 0, toPx(12)); setTextColor(Color.parseColor(COLOR_TEXT_MAIN)) })
        container.addView(createFeaturedPlaceCard("Goa, India", "Golden beaches and vibrant coastal heritage", "4.8"))
        container.addView(createFeaturedPlaceCard("Hyderabad, India", "Historic monuments and world-class biryani", "4.9"))
        container.addView(createFeaturedPlaceCard("Manali, India", "Majestic mountain peaks and alpine valleys", "4.9"))
        container.addView(createFeaturedPlaceCard("Chennai, India", "Temples, coastal culture and South Indian food", "4.7"))

        container.addView(TextView(this).apply { text = "Recent Trips"; textSize = 18f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, toPx(16), 0, toPx(12)); setTextColor(Color.parseColor(COLOR_TEXT_MAIN)) })
        
        if (savedTripsList.isEmpty()) {
            container.addView(createEmptyState("No trips planned yet. Tap Quick Plan to start!"))
        } else {
            savedTripsList.take(3).forEach { trip ->
                container.addView(createTripCard(trip))
            }
        }

        scroller.addView(container)
        return scroller
    }

    private fun buildExploreScreenLayout(): View {
        val rootLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(toPx(16), toPx(16), toPx(16), toPx(16))
        }
        rootLayout.addView(TextView(this).apply { text = "Discover Destinations"; textSize = 22f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, 0, 0, toPx(16)); setTextColor(Color.parseColor(COLOR_TEXT_MAIN)) })

        val searchBox = createRoundedEditText("Search places, destinations...")
        rootLayout.addView(searchBox)

        val suggestionsContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = toPx(12).toFloat()
                setStroke(toPx(1), Color.parseColor(COLOR_BORDER))
            }
            visibility = View.GONE
            layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, 0, 0, toPx(16)) }
        }
        rootLayout.addView(suggestionsContainer)

        val searchHandler = Handler(Looper.getMainLooper())
        var searchRunnable: Runnable? = null

        searchBox.addTextChangedListener(object : android.text.TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                searchRunnable?.let { searchHandler.removeCallbacks(it) }
                val query = s.toString().trim()
                if (query.length >= 2) {
                    searchRunnable = Runnable {
                        fetchAutocompleteSuggestions(query) { suggestions ->
                            suggestionsContainer.removeAllViews()
                            if (suggestions.isNotEmpty()) {
                                suggestionsContainer.visibility = View.VISIBLE
                                suggestions.forEach { item ->
                                    val tv = TextView(this@MainActivity).apply {
                                        text = "📍 $item"
                                        setPadding(toPx(16), toPx(12), toPx(16), toPx(12))
                                        textSize = 14f
                                        setTextColor(Color.parseColor(COLOR_TEXT_MAIN))
                                        isClickable = true
                                        setOnClickListener {
                                            searchBox.setText(item)
                                            suggestionsContainer.visibility = View.GONE
                                            destination = item
                                            navigateTo(Screen.PLANNER)
                                        }
                                    }
                                    suggestionsContainer.addView(tv)
                                }
                            } else {
                                suggestionsContainer.visibility = View.GONE
                            }
                        }
                    }
                    searchHandler.postDelayed(searchRunnable!!, 300)
                } else {
                    suggestionsContainer.visibility = View.GONE
                }
            }
            override fun afterTextChanged(s: android.text.Editable?) {}
        })

        val categories = listOf("Trending", "Beaches", "Mountains", "Cultural", "Adventure")
        val catScroll = HorizontalScrollView(this).apply {
            val inner = LinearLayout(this@MainActivity).apply { orientation = LinearLayout.HORIZONTAL; setPadding(0, toPx(4), 0, toPx(16)) }
            categories.forEach { cat ->
                inner.addView(createBadge(cat, "#F1F5F9", "#64748B"))
            }
            addView(inner)
        }
        rootLayout.addView(catScroll)

        val scroller = NestedScrollView(this).apply { isFillViewport = true }
        val contentContainer = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }

        contentContainer.addView(createFeaturedPlaceCard("Kyoto, Japan", "Experience ancient tradition & beauty", "4.9", "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e"))
        contentContainer.addView(createFeaturedPlaceCard("Santorini, Greece", "Iconic blue domes and sunsets", "4.8", "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff"))
        contentContainer.addView(createFeaturedPlaceCard("Swiss Alps, Switzerland", "Majestic peaks and alpine air", "4.9", "https://images.unsplash.com/photo-1531366936337-7c912a4589a7"))

        scroller.addView(contentContainer)
        rootLayout.addView(scroller)
        return rootLayout
    }

    private fun buildTripsScreenLayout(): View {
        val scroller = NestedScrollView(this).apply { isFillViewport = true }
        val layout = LinearLayout(this).apply { 
            orientation = LinearLayout.VERTICAL
            setPadding(toPx(16), toPx(16), toPx(16), toPx(16))
        }
        
        layout.addView(TextView(this).apply { text = "My Planned Trips"; textSize = 22f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, 0, 0, toPx(16)) })

        if (savedTripsList.isEmpty()) {
            layout.addView(createEmptyState("Start your first AI-planned trip!"))
            layout.addView(createPrimaryButton("PLAN A NEW TRIP") { navigateTo(Screen.PLANNER) })
        } else {
            savedTripsList.forEach { trip -> layout.addView(createTripCard(trip)) }
            layout.addView(createPrimaryButton("+ NEW PLAN") { navigateTo(Screen.PLANNER) })
        }
        
        scroller.addView(layout)
        return scroller
    }

    private fun buildPlannerFormLayout(): View {
        val scroller = NestedScrollView(this).apply { isFillViewport = true }
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(toPx(20), toPx(16), toPx(20), toPx(32))
        }

        layout.addView(TextView(this).apply { text = "Trip Details"; textSize = 22f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, 0, 0, toPx(4)) })
        layout.addView(TextView(this).apply { text = "Help our AI craft your perfect itinerary"; textSize = 13f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)); setPadding(0, 0, 0, toPx(20)) })

        layout.addView(createLabel("Destination"))
        val destContainer = RelativeLayout(this).apply { layoutParams = LinearLayout.LayoutParams(-1, -2) }
        
        val etDest = EditText(this).apply {
            hint = "Search city or destination (e.g. Goa, Hyderabad)..."
            setText(destination)
            setPadding(toPx(16), toPx(14), toPx(44), toPx(14))
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#F1F5F9"))
                cornerRadius = toPx(12).toFloat()
            }
            layoutParams = RelativeLayout.LayoutParams(-1, -2)
        }
        destContainer.addView(etDest)

        val btnClear = TextView(this).apply {
            text = "✖"
            textSize = 14f
            setTextColor(Color.parseColor(COLOR_TEXT_MUTED))
            setPadding(toPx(12), toPx(14), toPx(16), toPx(14))
            visibility = if (destination.isNotEmpty()) View.VISIBLE else View.GONE
            val lp = RelativeLayout.LayoutParams(-2, -2).apply {
                addRule(RelativeLayout.ALIGN_PARENT_RIGHT)
                addRule(RelativeLayout.CENTER_VERTICAL)
            }
            layoutParams = lp
            isClickable = true
            setOnClickListener {
                etDest.setText("")
                destination = ""
                visibility = View.GONE
            }
        }
        destContainer.addView(btnClear)
        layout.addView(destContainer)

        val suggestionsContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = toPx(12).toFloat()
                setStroke(toPx(1), Color.parseColor(COLOR_BORDER))
            }
            visibility = View.GONE
            layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, toPx(4), 0, toPx(12)) }
        }
        layout.addView(suggestionsContainer)

        val searchHandler = Handler(Looper.getMainLooper())
        var searchRunnable: Runnable? = null

        etDest.addTextChangedListener(object : android.text.TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                val query = s.toString().trim()
                btnClear.visibility = if (query.isNotEmpty()) View.VISIBLE else View.GONE
                destination = query

                searchRunnable?.let { searchHandler.removeCallbacks(it) }
                if (query.length >= 2) {
                    searchRunnable = Runnable {
                        fetchAutocompleteSuggestions(query) { suggestions ->
                            suggestionsContainer.removeAllViews()
                            if (suggestions.isNotEmpty()) {
                                suggestionsContainer.visibility = View.VISIBLE
                                suggestions.forEach { item ->
                                    val tv = TextView(this@MainActivity).apply {
                                        text = "📍 $item"
                                        setPadding(toPx(16), toPx(12), toPx(16), toPx(12))
                                        textSize = 13f
                                        setTextColor(Color.parseColor(COLOR_TEXT_MAIN))
                                        isClickable = true
                                        setOnClickListener {
                                            etDest.setText(item)
                                            destination = item
                                            suggestionsContainer.visibility = View.GONE
                                        }
                                    }
                                    suggestionsContainer.addView(tv)
                                }
                            } else {
                                suggestionsContainer.visibility = View.VISIBLE
                                val tvNo = TextView(this@MainActivity).apply {
                                    text = "No matching destinations found"
                                    setPadding(toPx(16), toPx(12), toPx(16), toPx(12))
                                    textSize = 12f
                                    setTextColor(Color.parseColor(COLOR_TEXT_MUTED))
                                }
                                suggestionsContainer.addView(tvNo)
                            }
                        }
                    }
                    searchHandler.postDelayed(searchRunnable!!, 300)
                } else {
                    suggestionsContainer.visibility = View.GONE
                }
            }
            override fun afterTextChanged(s: android.text.Editable?) {}
        })

        // Date and Duration
        val row1 = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        val col1 = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; layoutParams = LinearLayout.LayoutParams(0, -2, 1.5f) }
        col1.addView(createLabel("Travel Date"))
        val tvDate = createSelectionField(travelDateStr) { showDatePicker { date -> travelDateStr = date; (it as TextView).text = date } }
        col1.addView(tvDate)
        
        val col2 = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; layoutParams = LinearLayout.LayoutParams(0, -2, 1f); setPadding(toPx(12), 0, 0, 0) }
        col2.addView(createLabel("Days"))
        val etDays = createRoundedEditText("3").apply { setText(travelDays.toString()); inputType = InputType.TYPE_CLASS_NUMBER }
        col2.addView(etDays)
        row1.addView(col1); row1.addView(col2)
        layout.addView(row1)

        // People
        layout.addView(createLabel("Travelers Count"))
        val etPeople = createRoundedEditText("1").apply { setText(numberOfTravelers.toString()); inputType = InputType.TYPE_CLASS_NUMBER }
        layout.addView(etPeople)

        // Budget Style
        layout.addView(createLabel("Budget Style"))
        val budgetRow = createChoiceRow(listOf("Budget", "Moderate", "Premium"), listOf("🪙", "💵", "💎"), budgetPreference) { budgetPreference = it }
        layout.addView(budgetRow)

        val btnGenerate = createPrimaryButton("GENERATE SMART ITINERARY") {
            if (destination.isBlank()) {
                showToast("Please select or enter a destination")
                return@createPrimaryButton
            }
            destination = etDest.text.toString().trim()
            travelDays = etDays.text.toString().toIntOrNull() ?: 3
            numberOfTravelers = etPeople.text.toString().toIntOrNull() ?: 1
            
            generateItinerary()
        }
        layout.addView(btnGenerate)

        scroller.addView(layout)
        return scroller
    }

    private val tripViewModel: TripViewModel by lazy {
        androidx.lifecycle.ViewModelProvider(this)[TripViewModel::class.java]
    }

    private fun generateItinerary() {
        val request = TripRequest(
            startingLocation = startingLocation,
            destination = destination,
            startDate = travelDateStr,
            endDate = travelDateStr,
            travelers = numberOfTravelers,
            budget = budgetPreference,
            interests = interestsStr,
            travelStyle = travelCompanion
        )

        val loadingLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER
            setPadding(toPx(32), toPx(32), toPx(32), toPx(32))
            addView(ProgressBar(this@MainActivity))
            addView(TextView(this@MainActivity).apply { text = "WanderAI is thinking..."; textSize = 16f; setPadding(0, toPx(16), 0, 0); typeface = Typeface.DEFAULT_BOLD })
            addView(TextView(this@MainActivity).apply { text = "Generating smart itinerary via ${SecureStorage.getProvider(this@MainActivity)}..."; textSize = 12f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)); gravity = Gravity.CENTER })
            
            val btnCancel = createSecondaryButton("Cancel Generation") {
                tripViewModel.cancelGeneration()
                navigateTo(Screen.PLANNER)
            }
            addView(btnCancel)
        }
        contentArea.removeAllViews()
        contentArea.addView(loadingLayout)

        tripViewModel.generateTrip(this, request)

        lifecycleScope.launch {
            tripViewModel.uiState.collect { state ->
                when (state) {
                    is UiState.Success -> {
                        currentItineraryData = state.trip.toJSONObject()
                        savePersistentData()
                        tripViewModel.resetState()
                        navigateTo(Screen.RESULTS)
                    }
                    is UiState.Error -> {
                        showToast("Generation failed: ${state.message}. Using template fallback.")
                        currentItineraryData = createMockItinerary()
                        savePersistentData()
                        tripViewModel.resetState()
                        navigateTo(Screen.RESULTS)
                    }
                    else -> {}
                }
            }
        }
    }

    private fun buildItineraryResultLayout(): View {
        val data = currentItineraryData ?: return createEmptyState("No plan found.")
        val scroller = NestedScrollView(this).apply { isFillViewport = true }
        val layout = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(toPx(16), toPx(16), toPx(16), toPx(32)) }

        layout.addView(TextView(this).apply { text = "Your Trip to ${data.optString("destination")}"; textSize = 24f; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.parseColor(COLOR_PRIMARY)) })
        layout.addView(TextView(this).apply { text = "${data.optString("days")} Days | ${data.optString("budget")} Plan"; textSize = 14f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)); setPadding(0, 0, 0, toPx(8)) })

        val tvWeather = TextView(this).apply {
            text = "🌤️ Fetching live weather forecast..."
            textSize = 13f
            setTextColor(Color.parseColor(COLOR_PRIMARY))
            setPadding(0, 0, 0, toPx(16))
            typeface = Typeface.DEFAULT_BOLD
        }
        layout.addView(tvWeather)
        fetchLiveWeather(data.optString("destination")) { weatherInfo ->
            tvWeather.text = weatherInfo
        }

        val gems = data.optJSONArray("hiddenGems")
        if (gems != null && gems.length() > 0) {
            layout.addView(TextView(this).apply { text = "✨ Local Hidden Gems"; textSize = 16f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, toPx(8), 0, toPx(8)) })
            val gemScroll = HorizontalScrollView(this).apply { 
                val inner = LinearLayout(this@MainActivity).apply { orientation = LinearLayout.HORIZONTAL }
                for (i in 0 until gems.length()) inner.addView(createHiddenGemCard(gems.getJSONObject(i)))
                addView(inner)
            }
            layout.addView(gemScroll)
        }

        val daysList = data.optJSONArray("daysList") ?: data.optJSONArray("days") ?: data.optJSONArray("schedule")
        if (daysList != null) {
            for (i in 0 until daysList.length()) {
                val dayObj = daysList.getJSONObject(i)
                val dayNum = dayObj.optInt("day", i + 1)
                layout.addView(createDaySection(dayNum, dayObj))
            }
        }

        layout.addView(createHotelComparisonCard(data.optString("destination"), data.optString("budget")))

        val btnSave = createPrimaryButton("SAVE THIS TRIP") {
            if (!savedTripsList.any { it.optString("id") == data.optString("id") }) {
                savedTripsList.add(data)
                savePersistentData()
                showToast("Trip saved successfully!")
            }
            navigateTo(Screen.TRIPS)
        }
        layout.addView(btnSave)
        
        val btnSharePdf = createSecondaryButton("📄 SHARE AS PDF") {
            generateAndSharePdfItinerary(data)
        }
        layout.addView(btnSharePdf)

        val btnShareText = createSecondaryButton("📱 SHARE AS TEXT") {
            val dest = data.optString("destination")
            val days = data.optString("days")
            val budget = data.optString("budget")
            val shareText = StringBuilder().apply {
                append("✈️ WanderAI Itinerary: Trip to $dest\n")
                append("Duration: $days Days | Budget: $budget\n\n")
                val daysList = data.optJSONArray("daysList") ?: data.optJSONArray("days")
                if (daysList != null) {
                    for (i in 0 until daysList.length()) {
                        val dObj = daysList.getJSONObject(i)
                        append("Day ${i + 1}: ${dObj.optString("title", dObj.optString("theme", "Exploration"))}\n")
                        val stops = dObj.optJSONArray("stops") ?: dObj.optJSONArray("activities")
                        if (stops != null) {
                            for (j in 0 until stops.length()) {
                                val st = stops.getJSONObject(j)
                                append("  • ${st.optString("time", st.optString("startTime", ""))}: ${st.optString("name", st.optString("activity", ""))}\n")
                            }
                        }
                        append("\n")
                    }
                }
                append("Generated by WanderAI Smart Travel Planner.")
            }.toString()

            val shareIntent = Intent().apply {
                action = Intent.ACTION_SEND
                putExtra(Intent.EXTRA_SUBJECT, "WanderAI Itinerary - $dest")
                putExtra(Intent.EXTRA_TEXT, shareText)
                type = "text/plain"
            }
            startActivity(Intent.createChooser(shareIntent, "Share Itinerary via"))
        }
        layout.addView(btnShareText)

        scroller.addView(layout)
        return scroller
    }

    private fun generateAndSharePdfItinerary(data: JSONObject) {
        try {
            val pdfDocument = android.graphics.pdf.PdfDocument()
            val pageInfo = android.graphics.pdf.PdfDocument.PageInfo.Builder(595, 842, 1).create()
            val page = pdfDocument.startPage(pageInfo)
            val canvas = page.canvas
            val paint = android.graphics.Paint()

            val dest = data.optString("destination", "Destination")
            val days = data.optString("days", "3")
            val budget = data.optString("budget", "Moderate")

            paint.color = Color.parseColor("#0D9488")
            paint.textSize = 18f
            paint.isFakeBoldText = true
            canvas.drawText("WanderAI Itinerary: Trip to $dest", 40f, 50f, paint)

            paint.color = Color.parseColor("#64748B")
            paint.textSize = 11f
            paint.isFakeBoldText = false
            canvas.drawText("Duration: $days Days | Budget: $budget Plan", 40f, 70f, paint)
            canvas.drawText("Generated by WanderAI Smart Travel Planner", 40f, 85f, paint)

            var y = 120f
            val daysList = data.optJSONArray("daysList") ?: data.optJSONArray("days")
            if (daysList != null) {
                for (i in 0 until minOf(daysList.length(), 4)) {
                    val dayObj = daysList.getJSONObject(i)
                    paint.isFakeBoldText = true
                    paint.color = Color.parseColor("#0D9488")
                    paint.textSize = 13f
                    canvas.drawText("Day ${i + 1}: ${dayObj.optString("title", dayObj.optString("theme", "Exploration"))}", 40f, y, paint)
                    y += 18f

                    paint.isFakeBoldText = false
                    paint.color = Color.DKGRAY
                    paint.textSize = 10f
                    val stops = dayObj.optJSONArray("stops") ?: dayObj.optJSONArray("activities")
                    if (stops != null) {
                        for (j in 0 until minOf(stops.length(), 3)) {
                            val stop = stops.getJSONObject(j)
                            val name = stop.optString("name", stop.optString("activity", "Attraction"))
                            val time = stop.optString("startTime", stop.optString("time", "09:00 AM"))
                            canvas.drawText("  • $time: $name", 50f, y, paint)
                            y += 15f
                        }
                    }
                    y += 10f
                }
            }

            pdfDocument.finishPage(page)

            val pdfFile = java.io.File(cacheDir, "WanderAI_${dest.replace(" ", "_")}_Itinerary.pdf")
            pdfDocument.writeTo(java.io.FileOutputStream(pdfFile))
            pdfDocument.close()

            val contentUri = androidx.core.content.FileProvider.getUriForFile(this, "$packageName.fileprovider", pdfFile)
            val shareIntent = Intent(Intent.ACTION_SEND).apply {
                type = "application/pdf"
                putExtra(Intent.EXTRA_STREAM, contentUri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            startActivity(Intent.createChooser(shareIntent, "Share PDF Itinerary via"))
        } catch (e: Exception) {
            Log.e(TAG, "PDF generation error", e)
            showToast("Failed to generate PDF: ${e.message}")
        }
    }

    private fun buildProfileScreenLayout(): View {
        val scroller = NestedScrollView(this).apply { isFillViewport = true }
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(toPx(20), toPx(24), toPx(20), toPx(24))
            gravity = Gravity.CENTER_HORIZONTAL
        }
        
        val firebaseUser = auth?.currentUser
        val uid = firebaseUser?.uid ?: "local_user"
        val prefs = getSharedPreferences("WanderAIPrefs", Context.MODE_PRIVATE)

        val defaultName = firebaseUser?.displayName ?: prefs.getString("profile_name_$uid", "Explorer") ?: "Explorer"
        val defaultEmail = firebaseUser?.email ?: prefs.getString("profile_email_$uid", "local@wanderai.app") ?: "local@wanderai.app"
        val defaultMobile = prefs.getString("profile_mobile_$uid", "+1 (555) 019-2834") ?: "+1 (555) 019-2834"
        val defaultCreated = prefs.getString("profile_created_$uid", "August 2026") ?: "August 2026"

        if (isFirebaseAvailable && db != null) {
            db!!.collection("users").document(uid).get().addOnSuccessListener { document ->
                if (document != null && document.exists()) {
                    val remoteName = document.getString("fullName")
                    val remoteMobile = document.getString("mobile")
                    if (!remoteName.isNullOrEmpty()) prefs.edit().putString("profile_name_$uid", remoteName).apply()
                    if (!remoteMobile.isNullOrEmpty()) prefs.edit().putString("profile_mobile_$uid", remoteMobile).apply()
                }
            }
        }

        layout.addView(createCircularIcon(defaultName.take(1).uppercase(), COLOR_PRIMARY_LIGHT, Color.parseColor(COLOR_PRIMARY), toPx(80)))
        layout.addView(TextView(this).apply { text = defaultName; textSize = 22f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, toPx(12), 0, 0); setTextColor(Color.parseColor(COLOR_TEXT_MAIN)) })
        layout.addView(TextView(this).apply { text = defaultEmail; textSize = 14f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)); setPadding(0, 0, 0, toPx(16)) })

        val btnEditProfile = createSecondaryButton("✏️ Edit Profile") {
            showEditProfileDialog(defaultName, defaultMobile, uid) {
                navigateTo(Screen.PROFILE)
            }
        }
        layout.addView(btnEditProfile)
        
        val stats = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; layoutParams = LinearLayout.LayoutParams(-1, -2); setPadding(0, toPx(20), 0, toPx(24)) }
        stats.addView(createTripStat(savedTripsList.size, "Trips"))
        stats.addView(createTripStat(12, "Countries"))
        stats.addView(createTripStat(45, "Check-ins"))
        layout.addView(stats)

        layout.addView(createProfileSectionHeader("USER INFORMATION"))
        layout.addView(createPrefLine("Full Name", defaultName))
        layout.addView(createPrefLine("Email", defaultEmail))
        layout.addView(createPrefLine("Mobile", defaultMobile))
        layout.addView(createPrefLine("Member Since", defaultCreated))

        val storageAuditBtn = createSecondaryButton("🔍 Storage Audit & Debug") {
            showStorageAuditDialog()
        }
        layout.addView(storageAuditBtn)

        layout.addView(View(this).apply { layoutParams = LinearLayout.LayoutParams(-1, toPx(16)) })
        layout.addView(createSecondaryButton("SIGN OUT", Color.parseColor("#EF4444")) {
            if (isFirebaseAvailable) auth?.signOut()
            navigateTo(Screen.AUTH_LOGIN)
        })

        layout.addView(createSecondaryButton("DELETE ACCOUNT", Color.parseColor("#991B1B")) {
            AlertDialog.Builder(this@MainActivity)
                .setTitle("Delete Account")
                .setMessage("Are you sure you want to delete your account? This action is permanent and will remove all your data.")
                .setPositiveButton("Delete") { _, _ ->
                    val user = auth?.currentUser
                    if (user != null) {
                        val uid = user.uid
                        if (isFirebaseAvailable && db != null) {
                            db!!.collection("users").document(uid).delete()
                        }
                        user.delete().addOnCompleteListener { task ->
                            if (task.isSuccessful) {
                                showToast("Account deleted successfully.")
                                navigateTo(Screen.AUTH_LOGIN)
                            } else {
                                showToast("Deletion failed: ${task.exception?.message}. Please re-sign in and try again.")
                            }
                        }
                    } else {
                        navigateTo(Screen.AUTH_LOGIN)
                    }
                }
                .setNegativeButton("Cancel", null)
                .show()
        })

        scroller.addView(layout)
        return scroller
    }

    private fun showEditProfileDialog(currentName: String, currentMobile: String, uid: String, onUpdated: () -> Unit) {
        val dialogLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(toPx(24), toPx(20), toPx(24), toPx(20))
        }

        val etName = createRoundedEditText("Full Name").apply { setText(currentName) }
        val etMobile = createRoundedEditText("Mobile Number").apply { 
            setText(currentMobile)
            inputType = InputType.TYPE_CLASS_PHONE
        }

        dialogLayout.addView(TextView(this).apply { text = "Update Profile"; textSize = 18f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, 0, 0, toPx(16)) })
        dialogLayout.addView(etName)
        dialogLayout.addView(etMobile)

        AlertDialog.Builder(this)
            .setView(dialogLayout)
            .setPositiveButton("Save") { _, _ ->
                val newName = etName.text.toString().trim()
                val newMobile = etMobile.text.toString().trim()
                if (newName.isNotEmpty() && newMobile.isNotEmpty()) {
                    val prefs = getSharedPreferences("WanderAIPrefs", Context.MODE_PRIVATE)
                    prefs.edit().putString("profile_name_$uid", newName)
                        .putString("profile_mobile_$uid", newMobile)
                        .apply()

                    if (isFirebaseAvailable && db != null) {
                        db!!.collection("users").document(uid).update(
                            mapOf("fullName" to newName, "mobile" to newMobile)
                        ).addOnFailureListener {
                            db!!.collection("users").document(uid).set(
                                mapOf("fullName" to newName, "mobile" to newMobile)
                            )
                        }
                    }
                    showToast("Profile updated successfully!")
                    onUpdated()
                } else {
                    showToast("Fields cannot be empty.")
                }
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun showHostInputDialog() {
        val input = EditText(this).apply {
            setText(ollamaHost)
            setSelection(ollamaHost.length)
        }
        AlertDialog.Builder(this)
            .setTitle("Ollama Server URL")
            .setMessage("Set your computer's Ollama server URL (e.g. http://10.0.2.2:11434 for emulator or http://192.168.x.x:11434 for device):")
            .setView(input)
            .setPositiveButton("Save") { _, _ ->
                val newHost = input.text.toString().trim()
                if (newHost.isNotEmpty()) {
                    ollamaHost = newHost
                    savePersistentData()
                    showToast("Ollama host set to $ollamaHost")
                    checkAIServerStatus()
                    navigateTo(Screen.PROFILE)
                }
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun showLlmSettingsDialog() {
        val options = arrayOf("Ollama (Local AI)", "Cloud API (OpenAI / Gemini)", "Auto (Cloud with Ollama Fallback)")
        val currentIdx = when (llmProviderMode) {
            "Cloud" -> 1
            "Auto" -> 2
            else -> 0
        }

        AlertDialog.Builder(this)
            .setTitle("Select LLM Provider")
            .setSingleChoiceItems(options, currentIdx) { dialog, which ->
                llmProviderMode = when (which) {
                    1 -> "Cloud"
                    2 -> "Auto"
                    else -> "Ollama"
                }
                savePersistentData()
                dialog.dismiss()
                showToast("LLM Provider set to $llmProviderMode")
                navigateTo(Screen.PROFILE)
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun showApiKeyInputDialog() {
        val input = EditText(this).apply {
            setText(llmApiKey)
            hint = "Enter API Key (sk-...)"
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
        }
        AlertDialog.Builder(this)
            .setTitle("Cloud LLM API Key")
            .setMessage("Enter your API key for Cloud LLM provider:")
            .setView(input)
            .setPositiveButton("Save") { _, _ ->
                llmApiKey = input.text.toString().trim()
                savePersistentData()
                showToast("API key updated successfully")
                navigateTo(Screen.PROFILE)
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun showStorageAuditDialog() {
        val uid = getUserId()
        val file = java.io.File(filesDir.parent, "shared_prefs/WanderAIPrefs.xml")
        val auditText = """
            📦 DATA STORAGE AUDIT REPORT
            
            • Saved Trips Count: ${savedTripsList.size}
            • Expenses Count: ${expensesList.size}
            • Chat History Messages: ${chatHistory.size}
            • Active User ID: $uid
            • Storage Type: SharedPreferences + Firebase Firestore Cloud Sync
            • Local File Path:
              ${file.absolutePath}
              
            🔍 HOW TO INSPECT DATA:
            1. Android Studio: View -> Tool Windows -> App Inspection -> Device File Explorer.
            2. Navigate to: /data/data/com.travelapp/shared_prefs/WanderAIPrefs.xml
            3. ADB Terminal command:
               adb shell run-as com.travelapp cat /data/data/com.travelapp/shared_prefs/WanderAIPrefs.xml
        """.trimIndent()

        AlertDialog.Builder(this)
            .setTitle("Data Storage Audit")
            .setMessage(auditText)
            .setPositiveButton("Close", null)
            .show()
    }

    private fun buildChatScreenLayout(): View {
        val providerMode = SecureStorage.getProvider(this)
        val modelName = if (providerMode.equals("Ollama", ignoreCase = true)) SecureStorage.getOllamaModel(this) else "gpt-4o-mini"

        val layout = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(toPx(16), toPx(16), toPx(16), toPx(16)) }
        layout.addView(TextView(this).apply { text = "Travel AI Assistant ($providerMode: $modelName)"; textSize = 18f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, 0, 0, toPx(12)) })
        
        val chatScroller = NestedScrollView(this).apply { layoutParams = LinearLayout.LayoutParams(-1, 0, 1f) }
        val chatHistoryLayout = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        
        if (chatHistory.isEmpty()) {
            chatHistoryLayout.addView(createChatMessage("Hello! I'm your WanderAI travel assistant. Ask me anything about your trip starting from $startingLocation to $destination!", false))
        } else {
            chatHistory.forEach { chatHistoryLayout.addView(createChatMessage(it.first, it.second)) }
        }
        
        chatScroller.addView(chatHistoryLayout)
        layout.addView(chatScroller)
        
        val inputArea = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; setPadding(0, toPx(12), 0, 0); gravity = Gravity.CENTER_VERTICAL }
        val etMsg = createRoundedEditText("Ask about places, food, transport...").apply { layoutParams = LinearLayout.LayoutParams(0, -2, 1f) }
        val btnSend = Button(this).apply { text = "➤"; setTextColor(Color.WHITE); background = GradientDrawable().apply { setColor(Color.parseColor(COLOR_PRIMARY)); shape = GradientDrawable.OVAL }; layoutParams = LinearLayout.LayoutParams(toPx(48), toPx(48)); setPadding(0,0,0,0) }
        
        fun sendMessage(msgText: String) {
            val msg = msgText.trim()
            if (msg.isEmpty()) return

            btnSend.isEnabled = false
            etMsg.setText("")

            if (!chatHistory.any { it.first == msg && it.second }) {
                chatHistory.add(msg to true)
                chatHistoryLayout.addView(createChatMessage(msg, true))
            }

            val typingView = createChatMessage("🤖 WanderAI is typing...", false)
            chatHistoryLayout.addView(typingView)
            chatScroller.post { chatScroller.fullScroll(View.FOCUS_DOWN) }

            Thread {
                try {
                    val provider = getActiveLlmProvider(isJsonMode = false)
                    val itinerarySummary = currentItineraryData?.optString("summary") ?: "Trip starting from $startingLocation to $destination"
                    val sysPrompt = "You are WanderAI, a travel assistant. The user's trip is starting from $startingLocation to $destination. Their itinerary is: $itinerarySummary. Answer briefly and helpfully about places, food, transport and tips."
                    
                    val reply = provider.chat(sysPrompt, msg)
                    if (reply.isBlank()) throw Exception("Received empty response from AI server.")

                    Handler(Looper.getMainLooper()).post {
                        btnSend.isEnabled = true
                        chatHistoryLayout.removeView(typingView)
                        chatHistory.add(reply to false)
                        chatHistoryLayout.addView(createChatMessage(reply, false))
                        chatScroller.post { chatScroller.fullScroll(View.FOCUS_DOWN) }
                        savePersistentData()
                    }
                } catch (e: Exception) {
                    Log.e(TAG, "Chatbot error", e)
                    Handler(Looper.getMainLooper()).post {
                        btnSend.isEnabled = true
                        chatHistoryLayout.removeView(typingView)
                        val errMsg = "⚠️ Failed to get AI response: ${e.message ?: "Connection error"}"
                        
                        val errContainer = LinearLayout(this@MainActivity).apply {
                            orientation = LinearLayout.VERTICAL
                            setPadding(0, 0, 0, toPx(8))
                            addView(createChatMessage(errMsg, false))
                            
                            val btnRetry = TextView(this@MainActivity).apply {
                                text = "🔄 Tap to Retry"
                                textSize = 11f
                                typeface = Typeface.DEFAULT_BOLD
                                setTextColor(Color.parseColor(COLOR_PRIMARY))
                                setPadding(toPx(12), toPx(4), toPx(12), toPx(4))
                                isClickable = true
                                setOnClickListener {
                                    chatHistoryLayout.removeView(this@apply)
                                    sendMessage(msg)
                                }
                            }
                            addView(btnRetry)
                        }
                        chatHistoryLayout.addView(errContainer)
                        chatScroller.post { chatScroller.fullScroll(View.FOCUS_DOWN) }
                    }
                }
            }.start()
        }

        btnSend.setOnClickListener {
            sendMessage(etMsg.text.toString())
        }
        
        inputArea.addView(etMsg); inputArea.addView(btnSend)
        layout.addView(inputArea)
        
        return layout
    }

    // --- UI HELPER METHODS ---

    private fun toPx(dp: Int) = (dp * resources.displayMetrics.density).toInt()
    private fun showToast(m: String) = Toast.makeText(this, m, Toast.LENGTH_SHORT).show()
    
    private fun createLabel(s: String) = TextView(this).apply { text = s; textSize = 12f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)); setPadding(0, toPx(12), 0, toPx(4)) }
    private fun createRoundedEditText(hintText: String, isPassword: Boolean = false) = EditText(this).apply { hint = hintText; if (isPassword) inputType = 129; setPadding(toPx(16), toPx(14), toPx(16), toPx(14)); background = GradientDrawable().apply { setColor(Color.parseColor("#F1F5F9")); cornerRadius = toPx(12).toFloat() }; layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, 0, 0, toPx(12)) } }
    private fun createPrimaryButton(t: String, c: Int = Color.parseColor(COLOR_PRIMARY), a: (View) -> Unit) = Button(this).apply { text = t; setTextColor(Color.WHITE); typeface = Typeface.DEFAULT_BOLD; background = GradientDrawable().apply { setColor(c); cornerRadius = toPx(16).toFloat() }; layoutParams = LinearLayout.LayoutParams(-1, toPx(52)).apply { setMargins(0, toPx(16), 0, 0) }; setOnClickListener { a(this) } }
    private fun createSecondaryButton(t: String, c: Int = Color.parseColor(COLOR_PRIMARY), a: (View) -> Unit) = Button(this).apply { text = t; setTextColor(c); typeface = Typeface.DEFAULT_BOLD; background = GradientDrawable().apply { setColor(Color.TRANSPARENT); setStroke(toPx(1), Color.parseColor(COLOR_BORDER)); cornerRadius = toPx(16).toFloat() }; layoutParams = LinearLayout.LayoutParams(-1, toPx(52)).apply { setMargins(0, toPx(12), 0, 0) }; setOnClickListener { a(this) } }
    private fun createSelectionField(t: String, a: (View) -> Unit) = TextView(this).apply { text = t; textSize = 14f; setPadding(toPx(16), toPx(14), toPx(16), toPx(14)); background = GradientDrawable().apply { setColor(Color.parseColor("#F1F5F9")); cornerRadius = toPx(12).toFloat() }; setOnClickListener { a(this) } }
    private fun createChoiceRow(opts: List<String>, ics: List<String>, init: String, onS: (String) -> Unit) = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; opts.indices.forEach { i -> addView(TextView(this@MainActivity).apply { text = "${ics[i]} ${opts[i]}"; textSize = 11f; setPadding(toPx(8), toPx(10), toPx(8), toPx(10)); layoutParams = LinearLayout.LayoutParams(0, -2, 1f); gravity = Gravity.CENTER; background = getSelectionBg(opts[i] == init); setOnClickListener { onS(opts[i]); for (j in 0 until childCount) (getChildAt(j) as TextView).background = getSelectionBg(false); background = getSelectionBg(true) } }) } }
    private fun getSelectionBg(s: Boolean) = GradientDrawable().apply { setColor(if (s) Color.parseColor(COLOR_PRIMARY_LIGHT) else Color.parseColor("#F1F5F9")); cornerRadius = toPx(12).toFloat() }
    private fun createBadge(t: String, bg: String, tc: String) = TextView(this).apply { text = t; textSize = 10f; setPadding(toPx(8), toPx(2), toPx(8), toPx(2)); setTextColor(Color.parseColor(tc)); background = GradientDrawable().apply { setColor(Color.parseColor(bg)); cornerRadius = toPx(6).toFloat() }; layoutParams = LinearLayout.LayoutParams(-2, -2).apply { setMargins(0, 0, toPx(6), 0) } }
    private fun createWarningBox(m: String) = TextView(this).apply { text = m; textSize = 13f; setTextColor(Color.parseColor("#B91C1C")); setPadding(toPx(12), toPx(8), toPx(12), toPx(8)); background = GradientDrawable().apply { setColor(Color.parseColor("#FEF2F2")); cornerRadius = toPx(12).toFloat() }; layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, 0, 0, toPx(16)) } }
    private fun createCircularIcon(t: String, b: String, tc: Int, s: Int) = FrameLayout(this).apply { layoutParams = LinearLayout.LayoutParams(s, s); background = GradientDrawable().apply { setColor(Color.parseColor(b)); shape = GradientDrawable.OVAL }; addView(TextView(this@MainActivity).apply { text = t; setTextColor(tc); textSize = (s / 4).toFloat(); gravity = Gravity.CENTER; typeface = Typeface.DEFAULT_BOLD; layoutParams = FrameLayout.LayoutParams(-1, -1) }) }
    private fun createProfileSectionHeader(t: String) = TextView(this).apply { text = t; textSize = 14f; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)); setPadding(toPx(4), toPx(16), 0, toPx(8)) }
    private fun createTripStat(c: Int, l: String) = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; layoutParams = LinearLayout.LayoutParams(0, -2, 1f); addView(TextView(this@MainActivity).apply { text = c.toString(); textSize = 18f; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.parseColor(COLOR_PRIMARY)) }); addView(TextView(this@MainActivity).apply { text = l; textSize = 11f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)) }) }
    private fun createPrefLine(l: String, v: String) = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; setPadding(0, toPx(4), 0, toPx(4)); addView(TextView(this@MainActivity).apply { text = "$l:"; textSize = 13f; layoutParams = LinearLayout.LayoutParams(0, -2, 1f) }); addView(TextView(this@MainActivity).apply { text = v; textSize = 13f; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.parseColor(COLOR_PRIMARY)) }) }
    private fun createHiddenGemCard(g: JSONObject) = createStyledCard().apply { addView(TextView(this@MainActivity).apply { text = "💎 ${g.optString("name")}"; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.parseColor(COLOR_HIDDEN_GEM)) }); addView(TextView(this@MainActivity).apply { text = g.optString("why", "Offbeat location"); textSize = 13f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)) }) }
    private fun firebaseAuthWithGoogle(id: String) { auth?.signInWithCredential(GoogleAuthProvider.getCredential(id, null))?.addOnCompleteListener { if (it.isSuccessful) navigateTo(Screen.HOME) } }
    private fun toggleNavigationDrawerMenu() { 
        if (isDrawerOpen) { 
            if (drawerLayoutContainer.childCount > 1) drawerLayoutContainer.removeViewAt(1)
            isDrawerOpen = false 
        } else { 
            val overlay = FrameLayout(this).apply { 
                setBackgroundColor(Color.parseColor("#99000000"))
                setOnClickListener { toggleNavigationDrawerMenu() } 
            } 
            val menu = LinearLayout(this).apply { 
                orientation = LinearLayout.VERTICAL
                layoutParams = FrameLayout.LayoutParams(toPx(280), -1, Gravity.START)
                setBackgroundColor(Color.WHITE)
                
                val prefs = getSharedPreferences("WanderAIPrefs", Context.MODE_PRIVATE)
                val uid = getUserId()
                val fullName = auth?.currentUser?.displayName ?: prefs.getString("profile_name_$uid", "Explorer") ?: "Explorer"
                val email = auth?.currentUser?.email ?: prefs.getString("profile_email_$uid", "local@wanderai.app") ?: "local@wanderai.app"

                addView(LinearLayout(this@MainActivity).apply {
                    orientation = LinearLayout.VERTICAL
                    setBackgroundColor(Color.parseColor(COLOR_PRIMARY))
                    setPadding(toPx(20), toPx(40), toPx(20), toPx(20))
                    addView(TextView(this@MainActivity).apply { text = "WanderAI"; textSize = 22f; setTextColor(Color.WHITE); typeface = Typeface.DEFAULT_BOLD })
                    addView(TextView(this@MainActivity).apply { text = fullName; textSize = 14f; setTextColor(Color.parseColor("#CCFFFFFF")); setPadding(0, toPx(4), 0, 0) })
                    addView(TextView(this@MainActivity).apply { text = email; textSize = 12f; setTextColor(Color.parseColor("#99FFFFFF")) })
                })

                val navItems = listOf(
                    Triple("🏠 Home", Screen.HOME, "Home"),
                    Triple("🌍 Explore Trips", Screen.EXPLORE, "Explore"),
                    Triple("🎒 Saved Trips", Screen.TRIPS, "Trips"),
                    Triple("✈️ Plan Your Trip", Screen.PLANNER, "Planner"),
                    Triple("👤 My Profile", Screen.PROFILE, "Profile"),
                    Triple("⚙️ Travel Preferences", Screen.PROFILE, "Preferences"),
                    Triple("🔧 Settings", Screen.PROFILE, "Settings"),
                    Triple("ℹ️ About WanderAI", Screen.HOME, "About")
                )

                navItems.forEach { item ->
                    addView(TextView(this@MainActivity).apply { 
                        text = item.first
                        textSize = 15f
                        setTextColor(Color.parseColor(COLOR_TEXT_MAIN))
                        setPadding(toPx(20), toPx(16), toPx(20), toPx(16))
                        isClickable = true
                        setOnClickListener { 
                            toggleNavigationDrawerMenu()
                            if (item.third == "About") {
                                AlertDialog.Builder(this@MainActivity)
                                    .setTitle("About WanderAI")
                                    .setMessage("WanderAI v1.0\nProfessional AI-Powered Travel Planner.\nExplore the world with intelligent tailored itineraries.")
                                    .setPositiveButton("OK", null)
                                    .show()
                            } else {
                                navigateTo(item.second)
                            }
                        } 
                    })
                }

                addView(TextView(this@MainActivity).apply {
                    text = "🚪 Sign Out"
                    textSize = 15f
                    setTextColor(Color.parseColor("#EF4444"))
                    typeface = Typeface.DEFAULT_BOLD
                    setPadding(toPx(20), toPx(20), toPx(20), toPx(20))
                    isClickable = true
                    setOnClickListener {
                        toggleNavigationDrawerMenu()
                        if (isFirebaseAvailable) auth?.signOut()
                        navigateTo(Screen.AUTH_LOGIN)
                    }
                })
            } 
            overlay.addView(menu)
            drawerLayoutContainer.addView(overlay)
            isDrawerOpen = true 
        } 
    }

    private fun createStyledCard() = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(toPx(16), toPx(16), toPx(16), toPx(16)); background = GradientDrawable().apply { setColor(Color.WHITE); cornerRadius = toPx(16).toFloat(); setStroke(toPx(1), Color.parseColor(COLOR_BORDER)) }; layoutParams = LinearLayout.LayoutParams(toPx(200), -2).apply { setMargins(0, 0, toPx(12), toPx(12)) } }
    
    private fun createActionCard(t: String, d: String, c: String, a: () -> Unit) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL; setPadding(toPx(16), toPx(16), toPx(16), toPx(16)); layoutParams = LinearLayout.LayoutParams(0, -2, 1f)
        background = GradientDrawable().apply { setColor(Color.parseColor(c)); cornerRadius = toPx(20).toFloat() }
        setOnClickListener { a() }
        addView(TextView(this@MainActivity).apply { text = t; setTextColor(Color.WHITE); typeface = Typeface.DEFAULT_BOLD; textSize = 15f })
        addView(TextView(this@MainActivity).apply { text = d; setTextColor(Color.parseColor("#CCFFFFFF")); textSize = 11f; setPadding(0, toPx(2), 0, 0) })
    }

    private fun createTripCard(t: JSONObject) = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL; setPadding(toPx(12), toPx(12), toPx(12), toPx(12)); layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, 0, 0, toPx(12)) }
        background = GradientDrawable().apply { setColor(Color.WHITE); cornerRadius = toPx(16).toFloat(); setStroke(toPx(1), Color.parseColor(COLOR_BORDER)) }
        gravity = Gravity.CENTER_VERTICAL
        
        val icon = createCircularIcon("🎒", COLOR_PRIMARY_LIGHT, Color.parseColor(COLOR_PRIMARY), toPx(48))
        addView(icon)
        
        addView(LinearLayout(this@MainActivity).apply {
            orientation = LinearLayout.VERTICAL; layoutParams = LinearLayout.LayoutParams(0, -2, 1f); setPadding(toPx(12), 0, 0, 0)
            addView(TextView(this@MainActivity).apply { text = t.optString("destination"); typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.parseColor(COLOR_TEXT_MAIN)) })
            addView(TextView(this@MainActivity).apply { text = "${t.optString("date")} • ${t.optString("days")} Days"; textSize = 12f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)) })
        })
        
        addView(TextView(this@MainActivity).apply { text = "➜"; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)); setPadding(toPx(8), 0, 0, 0) })
        setOnClickListener { currentItineraryData = t; navigateTo(Screen.RESULTS) }
    }

    private fun getDestinationImageUrl(destination: String): Pair<String, String> {
        val lower = destination.lowercase()
        return when {
            lower.contains("goa") -> Pair("https://images.unsplash.com/photo-1512343879784-a960bf40e7f2", "Photo by Unsplash / Goa")
            lower.contains("hyderabad") -> Pair("https://images.unsplash.com/photo-1629814493631-fa6f1f2e15d8", "Photo by Unsplash / Hyderabad")
            lower.contains("chennai") -> Pair("https://images.unsplash.com/photo-1582510003544-4d00b7f74220", "Photo by Unsplash / Chennai")
            lower.contains("manali") -> Pair("https://images.unsplash.com/photo-1626621341517-bbf3d9990a23", "Photo by Unsplash / Manali")
            lower.contains("kerala") -> Pair("https://images.unsplash.com/photo-1602216056096-3b40cc0c9944", "Photo by Unsplash / Kerala")
            lower.contains("ooty") -> Pair("https://images.unsplash.com/photo-1589182373726-e4f658ab50f0", "Photo by Unsplash / Ooty")
            lower.contains("araku") -> Pair("https://images.unsplash.com/photo-1590523277543-a94d2e4eb00b", "Photo by Unsplash / Araku Valley")
            lower.contains("jaipur") -> Pair("https://images.unsplash.com/photo-1599661046827-dacff0c0f09a", "Photo by Unsplash / Jaipur")
            lower.contains("munnar") -> Pair("https://images.unsplash.com/photo-1593693397690-362cb9666fc2", "Photo by Unsplash / Munnar")
            lower.contains("bengaluru") || lower.contains("bangalore") -> Pair("https://images.unsplash.com/photo-1596176530529-78163a4f7af2", "Photo by Unsplash / Bengaluru")
            else -> Pair("https://images.unsplash.com/photo-1488646953014-85cb44e25828", "Photo by Unsplash / WanderAI")
        }
    }

    private fun createFeaturedPlaceCard(n: String, d: String, r: String, customUrl: String? = null): View {
        val (imgUrl, credit) = if (customUrl != null) Pair(customUrl, "Photo by Unsplash") else getDestinationImageUrl(n)
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(0, 0, 0, toPx(20))
            isClickable = true
            setOnClickListener {
                destination = n.split(",").first().trim()
                navigateTo(Screen.PLANNER)
            }
        }

        val imageView = ImageView(this).apply {
            layoutParams = LinearLayout.LayoutParams(-1, toPx(200))
            scaleType = ImageView.ScaleType.CENTER_CROP
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#E2E8F0"))
                cornerRadius = toPx(16).toFloat()
            }
            clipToOutline = true
        }

        Glide.with(this)
            .load(imgUrl)
            .placeholder(android.R.drawable.ic_menu_gallery)
            .error(android.R.drawable.ic_menu_report_image)
            .centerCrop()
            .into(imageView)

        card.addView(imageView)
        card.addView(LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, toPx(8), 0, 0)
            addView(TextView(this@MainActivity).apply { text = n; typeface = Typeface.DEFAULT_BOLD; textSize = 16f; layoutParams = LinearLayout.LayoutParams(0, -2, 1f); setTextColor(Color.parseColor(COLOR_TEXT_MAIN)) })
            addView(TextView(this@MainActivity).apply { text = "⭐ $r"; setTextColor(Color.parseColor(COLOR_ACCENT)); typeface = Typeface.DEFAULT_BOLD })
        })
        card.addView(TextView(this).apply { text = d; textSize = 13f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)) })
        card.addView(TextView(this).apply { text = credit; textSize = 10f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)); setPadding(0, toPx(2), 0, 0) })
        return card
    }

    private fun createEmptyState(m: String) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(0, toPx(40), 0, toPx(40))
        addView(TextView(this@MainActivity).apply { text = "📭"; textSize = 40f })
        addView(TextView(this@MainActivity).apply { text = m; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)); setPadding(0, toPx(12), 0, 0) })
    }

    private fun createDaySection(d: Int, s: JSONObject): View {
        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(toPx(16), toPx(16), toPx(16), toPx(16))
            background = GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = toPx(16).toFloat()
                setStroke(toPx(1), Color.parseColor(COLOR_BORDER))
            }
            layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, 0, 0, toPx(16)) }
        }

        container.addView(TextView(this).apply { 
            text = "Day $d: ${s.optString("title", s.optString("theme", "Exploration"))}"
            typeface = Typeface.DEFAULT_BOLD
            textSize = 16f
            setTextColor(Color.parseColor(COLOR_PRIMARY))
            setPadding(0, 0, 0, toPx(12))
        })

        // Stops / Activities
        val stops = s.optJSONArray("stops") ?: s.optJSONArray("activities")
        if (stops != null) {
            for (j in 0 until stops.length()) {
                val stop = stops.getJSONObject(j)
                val stopName = stop.optString("name", stop.optString("activity", "Attraction"))
                val time = stop.optString("time", stop.optString("startTime", "09:00 AM"))
                val duration = stop.optString("duration", "2 hours")
                val desc = stop.optString("description", stop.optString("location", ""))
                val entryFee = stop.optString("entryFee", stop.optString("estimatedCost", "Free (AI-estimated)"))
                val openHours = stop.optString("openHours", "09:00 AM - 06:00 PM")
                val bestTime = stop.optString("bestTime", "Morning")

                val stopCard = LinearLayout(this).apply {
                    orientation = LinearLayout.VERTICAL
                    setPadding(toPx(12), toPx(10), toPx(12), toPx(10))
                    background = GradientDrawable().apply {
                        setColor(Color.parseColor("#F8FAFC"))
                        cornerRadius = toPx(10).toFloat()
                    }
                    layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, 0, 0, toPx(10)) }

                    addView(TextView(this@MainActivity).apply { text = "🕒 $time ($duration) • Best: $bestTime"; textSize = 11f; setTextColor(Color.parseColor(COLOR_PRIMARY_DARK)); typeface = Typeface.DEFAULT_BOLD })
                    addView(TextView(this@MainActivity).apply { text = "📍 $stopName"; textSize = 14f; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.parseColor(COLOR_TEXT_MAIN)); setPadding(0, toPx(2), 0, toPx(2)) })
                    if (desc.isNotEmpty()) {
                        addView(TextView(this@MainActivity).apply { text = desc; textSize = 12f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)) })
                    }
                    addView(TextView(this@MainActivity).apply { text = "🎟️ Entry Fee: $entryFee  |  ⏰ Hours: $openHours"; textSize = 11f; setTextColor(Color.parseColor(COLOR_ACCENT)); setPadding(0, toPx(2), 0, 0) })
                }
                container.addView(stopCard)
            }
        }

        // Meals / Food Recommendations
        val meals = s.optJSONArray("meals")
        if (meals != null && meals.length() > 0) {
            container.addView(TextView(this).apply { text = "🍽️ Recommended Food & Dining"; textSize = 14f; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.parseColor(COLOR_TEXT_MAIN)); setPadding(0, toPx(8), 0, toPx(8)) })
            for (m in 0 until meals.length()) {
                val meal = meals.getJSONObject(m)
                val type = meal.optString("type", "Lunch")
                val time = meal.optString("time", "01:00 PM")
                val rest = meal.optString("restaurant", "Local Restaurant")
                val area = meal.optString("area", "City Center")
                val dishes = meal.optJSONArray("dishes")

                val mealCard = LinearLayout(this).apply {
                    orientation = LinearLayout.VERTICAL
                    setPadding(toPx(12), toPx(8), toPx(12), toPx(8))
                    background = GradientDrawable().apply {
                        setColor(Color.parseColor("#F1F5F9"))
                        cornerRadius = toPx(8).toFloat()
                    }
                    layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, 0, 0, toPx(8)) }

                    addView(TextView(this@MainActivity).apply { text = "$type ($time) • $rest ($area)"; textSize = 12f; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.parseColor(COLOR_TEXT_MAIN)) })
                    if (dishes != null) {
                        val sb = StringBuilder("Must-try dishes: ")
                        for (k in 0 until dishes.length()) {
                            val dObj = dishes.getJSONObject(k)
                            sb.append("${dObj.optString("name")} (${dObj.optString("price", "₹250")})")
                            if (k < dishes.length() - 1) sb.append(", ")
                        }
                        addView(TextView(this@MainActivity).apply { text = sb.toString(); textSize = 11f; setTextColor(Color.parseColor(COLOR_ACCENT)); setPadding(0, toPx(2), 0, 0) })
                    }
                }
                container.addView(mealCard)
            }
        }

        return container
    }

    private fun createChatMessage(m: String, u: Boolean) = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL; gravity = if (u) Gravity.END else Gravity.START; setPadding(0, 0, 0, toPx(12))
        val msg = TextView(this@MainActivity).apply {
            text = m; textSize = 13f; setPadding(toPx(14), toPx(10), toPx(14), toPx(10))
            setTextColor(if (u) Color.WHITE else Color.parseColor(COLOR_TEXT_MAIN))
            background = GradientDrawable().apply {
                setColor(Color.parseColor(if (u) COLOR_PRIMARY else "#F1F5F9"))
                val r = toPx(16).toFloat()
                cornerRadii = if (u) floatArrayOf(r,r, r,r, 0f,0f, r,r) else floatArrayOf(r,r, r,r, r,r, 0f,0f)
            }
            layoutParams = LinearLayout.LayoutParams(-2, -2).apply { maxWidth = (resources.displayMetrics.widthPixels * 0.75).toInt() }
        }
        addView(msg)
    }

    private fun showDatePicker(c: (String) -> Unit) {
        val cal = Calendar.getInstance()
        DatePickerDialog(this, { _, y, m, d -> c(String.format(Locale.US, "%d-%02d-%02d", y, m + 1, d)) }, cal.get(Calendar.YEAR), cal.get(Calendar.MONTH), cal.get(Calendar.DAY_OF_MONTH)).show()
    }

    private fun createMockItinerary(places: JSONArray = JSONArray()): JSONObject {
        val destLower = destination.lowercase()
        val (attractions, foodList, hiddenGem) = when {
            destLower.contains("goa") -> Triple(
                listOf("Basilica of Bom Jesus", "Calangute Beach & Water Sports", "Chapora Fort Sunset", "Dudhsagar Waterfalls", "Anjuna Flea Market"),
                listOf("Goan Fish Curry Rice", "Prawn Caldin", "Bebinca Cake"),
                Pair("Fontainhas Latin Quarter", "Colorful Portuguese heritage streets and winding alleys.")
            )
            destLower.contains("manali") -> Triple(
                listOf("Solang Valley Adventure", "Rohtang Pass Snow Point", "Hadimba Temple", "Old Manali Cafes", "Jogini Waterfall"),
                listOf("Himachali Dham", "Siddu with Ghee", "Trout Fish Fry"),
                Pair("Jogini Waterfall Trek", "Serene hidden waterfall trail surrounded by pine forests.")
            )
            destLower.contains("hyderabad") -> Triple(
                listOf("Charminar & Laad Bazaar", "Golconda Fort & Light Show", "Qutb Shahi Tombs", "Chowmahalla Palace", "Hussain Sagar Lake"),
                listOf("Hyderabadi Dum Biryani", "Haleem", "Irani Chai & Osmania Biscuit"),
                Pair("Paik Tombs", "Exquisite medieval limestone tombs with intricate stucco work.")
            )
            destLower.contains("araku") -> Triple(
                listOf("Borra Caves", "Katiki Waterfalls", "Coffee Plantations Museum", "Padmapuram Botanical Gardens", "Galikonda Viewpoint"),
                listOf("Bamboo Chicken", "Araku Organic Coffee", "Madugula Halwa"),
                Pair("Chaparai Water Cascades", "Natural rock slide waterfall stream.")
            )
            destLower.contains("chennai") -> Triple(
                listOf("Marina Beach Sunrise", "Kapaleeshwarar Temple", "Fort St. George Museum", "San Thome Basilica", "Mahabalipuram Shore Temple"),
                listOf("Filter Coffee & Idli", "Chettinad Chicken", "Kothu Parotta"),
                Pair("Adyar Eco Park", "Peaceful urban estuary and mangrove restoration reserve.")
            )
            else -> Triple(
                listOf("$destination City Center Landmarks", "$destination Cultural Museum", "$destination Scenic Park", "$destination Historic Fort"),
                listOf("Local Signature Thali", "Traditional Regional Speciality", "Local Street Snacks"),
                Pair("Historic Old Town Lane", "Charming traditional local alleyways.")
            )
        }

        val daysArr = JSONArray()
        for (i in 1..travelDays) {
            val stops = JSONArray().apply {
                val idx1 = (i - 1) * 2 % attractions.size
                val idx2 = ((i - 1) * 2 + 1) % attractions.size
                put(JSONObject().apply {
                    put("startTime", "09:00 AM")
                    put("endTime", "11:30 AM")
                    put("duration", "2.5 hours")
                    put("name", attractions[idx1])
                    put("description", "Explore renowned local landmark with rich history and scenic beauty.")
                    put("entryFee", "₹100 (AI-estimated)")
                    put("openHours", "09:00 AM - 06:00 PM")
                    put("bestTime", "Morning")
                })
                put(JSONObject().apply {
                    put("startTime", "02:30 PM")
                    put("endTime", "05:30 PM")
                    put("duration", "3 hours")
                    put("name", attractions[idx2])
                    put("description", "Popular attraction showcasing local culture and sightseeing.")
                    put("entryFee", "Free")
                    put("openHours", "10:00 AM - 08:00 PM")
                    put("bestTime", "Afternoon")
                })
            }

            val meals = JSONArray().apply {
                put(JSONObject().apply {
                    put("type", "Lunch")
                    put("time", "01:00 PM")
                    put("restaurant", "Top Rated Local Diner in $destination")
                    put("area", "City Center")
                    put("dishes", JSONArray().apply {
                        put(JSONObject().apply { put("name", foodList[0]); put("price", "₹350 (AI-estimated)") })
                        put(JSONObject().apply { put("name", foodList.getOrElse(1) { "Special Dish" }); put("price", "₹250 (AI-estimated)") })
                    })
                })
            }

            daysArr.put(JSONObject().apply {
                put("day", i)
                put("title", if (i == 1) "Icons & Heritage" else if (i == 2) "Nature & Scenic Views" else "Culture & Local Markets")
                put("stops", stops)
                put("meals", meals)
            })
        }

        return JSONObject().apply {
            put("id", System.currentTimeMillis().toString())
            put("destination", destination)
            put("days", travelDays)
            put("budget", budgetPreference)
            put("summary", "Personalized $travelDays-day itinerary for $destination tailored to $budgetPreference budget.")
            put("estimatedCost", if (budgetPreference == "Budget") "₹6,000" else if (budgetPreference == "Premium") "₹35,000" else "₹15,000")
            put("hiddenGems", JSONArray().apply {
                put(JSONObject().apply { put("name", hiddenGem.first); put("why", hiddenGem.second) })
            })
            put("daysList", daysArr)
        }
    }

    private fun fetchLiveWeather(destination: String, onWeatherFetched: (String) -> Unit) {
        Thread {
            try {
                // Free, keyless Open-Meteo Geocoding + Forecast API
                val geoUrl = "https://geocoding-api.open-meteo.com/v1/search?name=${java.net.URLEncoder.encode(destination, "UTF-8")}&count=1"
                val geoResp = okHttpClient.newCall(Request.Builder().url(geoUrl).build()).execute()
                val geoBody = geoResp.body?.string()
                var lat = 12.9716
                var lon = 77.5946
                if (geoResp.isSuccessful && !geoBody.isNullOrEmpty()) {
                    val results = JSONObject(geoBody).optJSONArray("results")
                    if (results != null && results.length() > 0) {
                        lat = results.getJSONObject(0).optDouble("latitude", lat)
                        lon = results.getJSONObject(0).optDouble("longitude", lon)
                    }
                }

                val weatherUrl = "https://api.open-meteo.com/v1/forecast?latitude=$lat&longitude=$lon&current=temperature_2m,weather_code"
                val response = okHttpClient.newCall(Request.Builder().url(weatherUrl).build()).execute()
                val body = response.body?.string()
                if (response.isSuccessful && !body.isNullOrEmpty()) {
                    val current = JSONObject(body).optJSONObject("current")
                    val temp = current?.optDouble("temperature_2m", 25.0) ?: 25.0
                    val code = current?.optInt("weather_code", 0) ?: 0
                    val desc = when {
                        code == 0 -> "Clear"
                        code in 1..3 -> "Partly Cloudy"
                        code in 45..48 -> "Foggy"
                        code in 51..67 -> "Rainy"
                        code in 71..77 -> "Snowy"
                        code >= 80 -> "Showers"
                        else -> "Pleasant"
                    }
                    val weatherStr = String.format(Locale.US, "🌤️ Live Weather: %.1f°C, %s", temp, desc)
                    Handler(Looper.getMainLooper()).post { onWeatherFetched(weatherStr) }
                } else {
                    Handler(Looper.getMainLooper()).post { onWeatherFetched("🌤️ Weather: Pleasant & Sunny") }
                }
            } catch (e: Exception) {
                Handler(Looper.getMainLooper()).post { onWeatherFetched("🌤️ Weather: Pleasant & Sunny") }
            }
        }.start()
    }

    private fun buildExpenseTrackerScreenLayout(): View {
        val scroller = NestedScrollView(this).apply { isFillViewport = true }
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(toPx(16), toPx(16), toPx(16), toPx(32))
        }

        layout.addView(TextView(this).apply {
            text = "Trip Expense Tracker"
            textSize = 24f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.parseColor(COLOR_PRIMARY))
            setPadding(0, 0, 0, toPx(16))
        })

        val totalSpent = expensesList.sumOf { it.optDouble("amount", 0.0) }
        val totalBudget = 1000.0
        val remaining = totalBudget - totalSpent

        val summaryCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(toPx(16), toPx(16), toPx(16), toPx(16))
            background = GradientDrawable().apply {
                setColor(Color.parseColor(COLOR_PRIMARY_LIGHT))
                cornerRadius = toPx(16).toFloat()
            }
            layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, 0, 0, toPx(20)) }
            
            addView(TextView(this@MainActivity).apply { text = "Total Budget: $$totalBudget"; textSize = 14f; setTextColor(Color.parseColor(COLOR_PRIMARY_DARK)) })
            addView(TextView(this@MainActivity).apply { text = "Total Spent: $$totalSpent"; textSize = 18f; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.parseColor(COLOR_TEXT_MAIN)) })
            addView(TextView(this@MainActivity).apply { text = "Remaining: $$remaining"; textSize = 14f; setTextColor(if (remaining >= 0) Color.parseColor("#059669") else Color.parseColor("#DC2626")) })
        }
        layout.addView(summaryCard)

        val btnAdd = createPrimaryButton("+ ADD EXPENSE") {
            showAddExpenseDialog {
                navigateTo(Screen.EXPENSES)
            }
        }
        layout.addView(btnAdd)

        layout.addView(TextView(this).apply { text = "Expense History"; textSize = 18f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, toPx(24), 0, toPx(12)); setTextColor(Color.parseColor(COLOR_TEXT_MAIN)) })

        if (expensesList.isEmpty()) {
            layout.addView(createEmptyState("No expenses recorded yet."))
        } else {
            expensesList.forEach { expense ->
                val card = LinearLayout(this).apply {
                    orientation = LinearLayout.HORIZONTAL
                    setPadding(toPx(12), toPx(12), toPx(12), toPx(12))
                    background = GradientDrawable().apply {
                        setColor(Color.WHITE)
                        cornerRadius = toPx(12).toFloat()
                        setStroke(toPx(1), Color.parseColor(COLOR_BORDER))
                    }
                    gravity = Gravity.CENTER_VERTICAL
                    layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, 0, 0, toPx(8)) }
                }

                val info = LinearLayout(this).apply {
                    orientation = LinearLayout.VERTICAL
                    layoutParams = LinearLayout.LayoutParams(0, -2, 1f)
                    addView(TextView(this@MainActivity).apply { text = expense.optString("category") + " - " + expense.optString("description"); typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.parseColor(COLOR_TEXT_MAIN)) })
                    addView(TextView(this@MainActivity).apply { text = expense.optString("date"); textSize = 11f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)) })
                }
                card.addView(info)

                card.addView(TextView(this).apply { text = "$${expense.optDouble("amount", 0.0)}"; textSize = 16f; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.parseColor(COLOR_PRIMARY)) })
                
                layout.addView(card)
            }
        }

        scroller.addView(layout)
        return scroller
    }

    private fun showAddExpenseDialog(onAdded: () -> Unit) {
        val dialogLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(toPx(24), toPx(20), toPx(24), toPx(20))
        }

        val etAmount = createRoundedEditText("Amount (e.g. 45.00)").apply { inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_FLAG_DECIMAL }
        val etDesc = createRoundedEditText("Description (e.g. Lunch at Seaside)")
        
        val categories = listOf("Food", "Transportation", "Hotels", "Activities", "Shopping", "Other")
        val catRow = createChoiceRow(categories, listOf("🍔", "🚗", "🏨", "🎟️", "🛍️", "🏷️"), "Food") { }

        dialogLayout.addView(TextView(this).apply { text = "Add New Expense"; textSize = 18f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, 0, 0, toPx(16)) })
        dialogLayout.addView(etAmount)
        dialogLayout.addView(createLabel("Category"))
        dialogLayout.addView(catRow)
        dialogLayout.addView(etDesc)

        AlertDialog.Builder(this)
            .setView(dialogLayout)
            .setPositiveButton("Add") { _, _ ->
                val amountStr = etAmount.text.toString().trim()
                val desc = etDesc.text.toString().trim()
                val amount = amountStr.toDoubleOrNull() ?: 0.0
                if (amount > 0) {
                    val expenseObj = JSONObject().apply {
                        put("id", System.currentTimeMillis().toString())
                        put("amount", amount)
                        put("category", "Food")
                        put("description", if (desc.isNotEmpty()) desc else "Travel Expense")
                        put("date", SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).format(Date()))
                    }
                    expensesList.add(expenseObj)
                    
                    val uid = getUserId()
                    val prefs = getSharedPreferences("WanderAIPrefs", Context.MODE_PRIVATE)
                    val arr = JSONArray()
                    expensesList.forEach { arr.put(it) }
                    prefs.edit().putString("expenses_$uid", arr.toString()).apply()

                    if (isFirebaseAvailable && db != null && uid != "local_user") {
                        val expenseId = expenseObj.optString("id")
                        val map = hashMapOf(
                            "expenseId" to expenseId,
                            "userId" to uid,
                            "amount" to amount,
                            "category" to "Food",
                            "description" to desc,
                            "createdAt" to SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.getDefault()).format(Date())
                        )
                        db!!.collection("users").document(uid).collection("expenses").document(expenseId).set(map)
                    }

                    showToast("Expense added successfully!")
                    onAdded()
                } else {
                    showToast("Please enter a valid amount.")
                }
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun createFlightComparisonCard(origin: String, dest: String, budget: String): View {
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(toPx(16), toPx(16), toPx(16), toPx(16))
            background = GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = toPx(16).toFloat()
                setStroke(toPx(1), Color.parseColor(COLOR_BORDER))
            }
            layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, toPx(16), 0, toPx(12)) }
        }

        card.addView(TextView(this).apply { text = "✈️ Parallel Live Flights ($origin ➔ $dest)"; textSize = 16f; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.parseColor(COLOR_TEXT_MAIN)); setPadding(0, 0, 0, toPx(12)) })

        val container = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        card.addView(container)

        container.addView(TextView(this).apply { text = "Searching Parallel.ai live flights..."; textSize = 13f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)) })

        fetchParallelFlights(origin, dest) { flights ->
            container.removeAllViews()
            for (i in 0 until flights.length()) {
                val f = flights.optJSONObject(i) ?: continue
                val row = LinearLayout(this).apply {
                    orientation = LinearLayout.HORIZONTAL
                    gravity = Gravity.CENTER_VERTICAL
                    setPadding(0, toPx(8), 0, toPx(8))
                    layoutParams = LinearLayout.LayoutParams(-1, -2)
                }
                val details = LinearLayout(this).apply {
                    orientation = LinearLayout.VERTICAL
                    layoutParams = LinearLayout.LayoutParams(0, -2, 1f)
                    addView(TextView(this@MainActivity).apply { text = f.optString("airline", "Airline"); typeface = Typeface.DEFAULT_BOLD; textSize = 13f; setTextColor(Color.parseColor(COLOR_TEXT_MAIN)) })
                    addView(TextView(this@MainActivity).apply { text = f.optString("schedule", "Direct"); textSize = 11f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)) })
                }
                row.addView(details)
                row.addView(TextView(this).apply { text = f.optString("price", "$220"); typeface = Typeface.DEFAULT_BOLD; textSize = 15f; setTextColor(Color.parseColor(COLOR_PRIMARY)) })
                container.addView(row)
            }
        }
        return card
    }

    private fun createHotelComparisonCard(destination: String, budget: String): View {
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(toPx(16), toPx(16), toPx(16), toPx(16))
            background = GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = toPx(16).toFloat()
                setStroke(toPx(1), Color.parseColor(COLOR_BORDER))
            }
            layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, toPx(8), 0, toPx(16)) }
        }

        card.addView(TextView(this).apply { text = "🏨 Recommended Places to Stay in $destination"; textSize = 16f; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.parseColor(COLOR_TEXT_MAIN)); setPadding(0, 0, 0, toPx(8)) })

        val filterScroll = HorizontalScrollView(this).apply {
            val inner = LinearLayout(this@MainActivity).apply { orientation = LinearLayout.HORIZONTAL; setPadding(0, 0, 0, toPx(12)) }
            listOf("Cheapest", "Best Rated", "Within Budget", "Resorts").forEach { f ->
                inner.addView(createBadge(f, "#F1F5F9", "#0D9488"))
            }
            addView(inner)
        }
        card.addView(filterScroll)

        val container = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        card.addView(container)

        container.addView(TextView(this).apply { text = "Searching Nuitée & Makcorps hotels..."; textSize = 12f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)) })

        val repo = HotelRepository(this)
        val request = HotelSearchRequest(destination = destination, checkInDate = travelDateStr, checkOutDate = travelDateStr)

        lifecycleScope.launch {
            val result = repo.searchHotels(request)
            val hotelsList = result.getOrDefault(emptyList())

            container.removeAllViews()
            if (hotelsList.isEmpty()) {
                container.addView(TextView(this@MainActivity).apply { text = "No live accommodation results found. Try adjusting check-in dates."; textSize = 12f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)) })
            } else {
                hotelsList.forEach { hotel ->
                    val itemCard = LinearLayout(this@MainActivity).apply {
                        orientation = LinearLayout.VERTICAL
                        setPadding(toPx(12), toPx(12), toPx(12), toPx(12))
                        background = GradientDrawable().apply {
                            setColor(Color.parseColor("#F8FAFC"))
                            cornerRadius = toPx(12).toFloat()
                            setStroke(toPx(1), Color.parseColor(COLOR_BORDER))
                        }
                        layoutParams = LinearLayout.LayoutParams(-1, -2).apply { setMargins(0, 0, 0, toPx(12)) }
                    }

                    val headerRow = LinearLayout(this@MainActivity).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
                    val imgView = ImageView(this@MainActivity).apply {
                        layoutParams = LinearLayout.LayoutParams(toPx(64), toPx(64))
                        scaleType = ImageView.ScaleType.CENTER_CROP
                        background = GradientDrawable().apply { setColor(Color.parseColor("#E2E8F0")); cornerRadius = toPx(8).toFloat() }
                        clipToOutline = true
                    }
                    Glide.with(this@MainActivity).load(hotel.imageUrl).placeholder(android.R.drawable.ic_menu_gallery).into(imgView)
                    headerRow.addView(imgView)

                    val info = LinearLayout(this@MainActivity).apply {
                        orientation = LinearLayout.VERTICAL
                        layoutParams = LinearLayout.LayoutParams(0, -2, 1f)
                        setPadding(toPx(12), 0, 0, 0)
                        addView(TextView(this@MainActivity).apply { text = hotel.name; typeface = Typeface.DEFAULT_BOLD; textSize = 14f; setTextColor(Color.parseColor(COLOR_TEXT_MAIN)) })
                        addView(TextView(this@MainActivity).apply { text = "⭐ ${hotel.rating} • ${hotel.category} • ${hotel.distanceKm} km from center"; textSize = 11f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)) })
                        addView(TextView(this@MainActivity).apply { text = hotel.address; textSize = 11f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)) })
                    }
                    headerRow.addView(info)
                    itemCard.addView(headerRow)

                    val priceRow = LinearLayout(this@MainActivity).apply {
                        orientation = LinearLayout.HORIZONTAL
                        gravity = Gravity.CENTER_VERTICAL
                        setPadding(0, toPx(8), 0, 0)
                    }

                    val priceInfo = LinearLayout(this@MainActivity).apply {
                        orientation = LinearLayout.VERTICAL
                        layoutParams = LinearLayout.LayoutParams(0, -2, 1f)
                        addView(TextView(this@MainActivity).apply { text = "₹${hotel.pricePerNightInr} / night"; typeface = Typeface.DEFAULT_BOLD; textSize = 14f; setTextColor(Color.parseColor(COLOR_PRIMARY)) })
                        addView(TextView(this@MainActivity).apply { text = if (hotel.isLivePrice) "Live Nuitée Rate" else "Price varies (Estimated)"; textSize = 10f; setTextColor(Color.parseColor(COLOR_ACCENT)) })
                    }
                    priceRow.addView(priceInfo)

                    val btnCheck = Button(this@MainActivity).apply {
                        text = "Check price"
                        textSize = 11f
                        setTextColor(Color.parseColor(COLOR_PRIMARY))
                        background = GradientDrawable().apply {
                            setColor(Color.WHITE)
                            setStroke(toPx(1), Color.parseColor(COLOR_PRIMARY))
                            cornerRadius = toPx(8).toFloat()
                        }
                        layoutParams = LinearLayout.LayoutParams(-2, toPx(36))
                        setOnClickListener {
                            val url = if (hotel.bookingUrl.isNotEmpty()) hotel.bookingUrl else "https://www.google.com/maps/search/?api=1&query=${Uri.encode("${hotel.name} $destination")}"
                            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
                            try { startActivity(intent) } catch (e: Exception) { showToast("Cannot open link") }
                        }
                    }
                    priceRow.addView(btnCheck)
                    itemCard.addView(priceRow)

                    if (hotel.otaComparisons.isNotEmpty()) {
                        val otaRow = LinearLayout(this@MainActivity).apply {
                            orientation = LinearLayout.HORIZONTAL
                            setPadding(0, toPx(6), 0, 0)
                        }
                        val sb = StringBuilder("OTAs: ")
                        hotel.otaComparisons.forEachIndexed { i, ota ->
                            sb.append("${ota.vendorName}: ₹${ota.priceInr}")
                            if (i < hotel.otaComparisons.size - 1) sb.append(" | ")
                        }
                        otaRow.addView(TextView(this@MainActivity).apply { text = sb.toString(); textSize = 10f; setTextColor(Color.parseColor("#475569")) })
                        itemCard.addView(otaRow)
                    }

                    container.addView(itemCard)
                }
            }
        }

        card.addView(TextView(this).apply { text = "Prices provided by Nuitée Connect & Makcorps comparison. Rates vary by availability."; textSize = 10f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)); setPadding(0, toPx(8), 0, 0) })
        return card
    }

    private fun fetchParallelFlights(origin: String, destination: String, onResults: (JSONArray) -> Unit) {
        val url = "https://api.parallel.ai/v1/flights/search"
        val apiKey = "" // Keyless mode: uses built-in local flight estimates unless a key is configured
        val payload = JSONObject().apply {
            put("origin", origin)
            put("destination", destination)
            put("departureDate", travelDateStr)
            put("travelers", numberOfTravelers)
            put("cabin", "economy")
        }

        Thread {
            try {
                val mediaType = "application/json; charset=utf-8".toMediaType()
                val reqBody = payload.toString().toRequestBody(mediaType)
                val request = Request.Builder()
                    .url(url)
                    .addHeader("Authorization", "Bearer $apiKey")
                    .addHeader("Content-Type", "application/json")
                    .post(reqBody)
                    .build()

                val response = okHttpClient.newCall(request).execute()
                val body = response.body?.string()
                if (response.isSuccessful && !body.isNullOrEmpty()) {
                    val json = JSONObject(body)
                    val flights = json.optJSONArray("flights") ?: json.optJSONArray("results") ?: JSONArray()
                    if (flights.length() > 0) {
                        Handler(Looper.getMainLooper()).post { onResults(flights) }
                        return@Thread
                    }
                }
                
                val arr = JSONArray().apply {
                    put(JSONObject().apply { put("airline", "AirConnect Express"); put("schedule", "08:30 AM - 11:15 AM"); put("price", "$220"); put("url", "https://parallel.ai") })
                    put(JSONObject().apply { put("airline", "Global Airways"); put("schedule", "02:15 PM - 05:00 PM"); put("price", "$265"); put("url", "https://parallel.ai") })
                }
                Handler(Looper.getMainLooper()).post { onResults(arr) }
            } catch (e: Exception) {
                val arr = JSONArray().apply {
                    put(JSONObject().apply { put("airline", "AirConnect Express"); put("schedule", "08:30 AM - 11:15 AM"); put("price", "$220"); put("url", "https://parallel.ai") })
                }
                Handler(Looper.getMainLooper()).post { onResults(arr) }
            }
        }.start()
    }

    private fun fetchParallelHotels(destination: String, onResults: (JSONArray) -> Unit) {
        val url = "https://api.parallel.ai/v1/hotels/search"
        val apiKey = "" // Keyless mode: uses built-in local hotel estimates unless a key is configured
        val payload = JSONObject().apply {
            put("destination", destination)
            put("checkInDate", travelDateStr)
            put("checkOutDate", travelDateStr)
            put("adults", numberOfTravelers)
            put("rooms", 1)
        }

        Thread {
            try {
                val mediaType = "application/json; charset=utf-8".toMediaType()
                val reqBody = payload.toString().toRequestBody(mediaType)
                val request = Request.Builder()
                    .url(url)
                    .addHeader("Authorization", "Bearer $apiKey")
                    .addHeader("Content-Type", "application/json")
                    .post(reqBody)
                    .build()

                val response = okHttpClient.newCall(request).execute()
                val body = response.body?.string()
                if (response.isSuccessful && !body.isNullOrEmpty()) {
                    val json = JSONObject(body)
                    val hotels = json.optJSONArray("hotels") ?: json.optJSONArray("results") ?: JSONArray()
                    if (hotels.length() > 0) {
                        Handler(Looper.getMainLooper()).post { onResults(hotels) }
                        return@Thread
                    }
                }

                val arr = JSONArray().apply {
                    put(JSONObject().apply { put("name", "Grand Horizon Resort & Spa"); put("rating", "⭐ 4.9 • Central"); put("price", "$95/night"); put("url", "https://parallel.ai") })
                    put(JSONObject().apply { put("name", "The Heritage Boutique Inn"); put("rating", "⭐ 4.7 • Historic"); put("price", "$80/night"); put("url", "https://parallel.ai") })
                }
                Handler(Looper.getMainLooper()).post { onResults(arr) }
            } catch (e: Exception) {
                val arr = JSONArray().apply {
                    put(JSONObject().apply { put("name", "Grand Horizon Resort & Spa"); put("rating", "⭐ 4.9 • Central"); put("price", "$95/night"); put("url", "https://parallel.ai") })
                }
                Handler(Looper.getMainLooper()).post { onResults(arr) }
            }
        }.start()
    }

    private fun fetchAutocompleteSuggestions(query: String, onResults: (List<String>) -> Unit) {
        if (query.length < 2) {
            onResults(emptyList())
            return
        }
        val url = "https://photon.komoot.io/api/?q=${URLEncoder.encode(query, "UTF-8")}&limit=5"
        Thread {
            try {
                val request = Request.Builder().url(url).build()
                val response = okHttpClient.newCall(request).execute()
                val body = response.body?.string()
                val list = mutableListOf<String>()
                if (response.isSuccessful && !body.isNullOrEmpty()) {
                    val json = JSONObject(body)
                    val features = json.optJSONArray("features")
                    if (features != null) {
                        for (i in 0 until features.length()) {
                            val feat = features.optJSONObject(i)
                            val props = feat?.optJSONObject("properties")
                            val name = props?.optString("name", "") ?: ""
                            val city = props?.optString("city", props.optString("state", props.optString("country", ""))) ?: ""
                            if (name.isNotEmpty()) {
                                list.add(if (city.isNotEmpty() && city != name) "$name, $city" else name)
                            }
                        }
                    }
                }
                Handler(Looper.getMainLooper()).post { onResults(list.distinct()) }
            } catch (e: Exception) {
                Handler(Looper.getMainLooper()).post { onResults(emptyList()) }
            }
        }.start()
    }
}
