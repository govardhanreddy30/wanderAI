package com.travelapp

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
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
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

    // OkHttp Client with robust timeouts for Ollama AI generation
    private val okHttpClient = OkHttpClient.Builder()
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(90, TimeUnit.SECONDS)
        .writeTimeout(60, TimeUnit.SECONDS)
        .build()

    // Application Navigation States
    private enum class Screen { AUTH_LOGIN, AUTH_SIGNUP, HOME, EXPLORE, TRIPS, PLANNER, PROFILE, RESULTS, CHAT }
    private var currentScreen = Screen.AUTH_LOGIN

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
            val task = GoogleSignIn.getSignedInAccountFromIntent(result.data)
            try {
                val account = task.getResult(ApiException::class.java)!!
                if (isFirebaseAvailable && auth != null) {
                    firebaseAuthWithGoogle(account.idToken!!)
                } else {
                    showToast("Firebase unavailable. Logged in locally.")
                    navigateTo(Screen.HOME)
                }
            } catch (e: ApiException) {
                showToast("Google sign in failed: ${e.message}")
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        
        try {
            FirebaseApp.initializeApp(this)
            auth = FirebaseAuth.getInstance()
            isFirebaseAvailable = true
        } catch (e: Exception) {
            Log.e(TAG, "Firebase unavailable.", e)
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

    private fun loadSavedData() {
        val prefs = getSharedPreferences("WanderAIPrefs", Context.MODE_PRIVATE)
        val savedTripsJson = prefs.getString("saved_trips", "[]")
        try {
            val arr = JSONArray(savedTripsJson)
            savedTripsList.clear()
            for (i in 0 until arr.length()) {
                savedTripsList.add(arr.getJSONObject(i))
            }
        } catch (e: Exception) { }
        
        val currentItineraryJson = prefs.getString("current_itinerary", null)
        if (currentItineraryJson != null) {
            try {
                currentItineraryData = JSONObject(currentItineraryJson)
            } catch (e: Exception) { }
        }

        ollamaHost = prefs.getString("ollama_host", "http://10.0.2.2:11434") ?: "http://10.0.2.2:11434"
        activeOllamaModel = prefs.getString("ollama_model", "llama3.2:3b") ?: "llama3.2:3b"
        selectedRadiusKm = prefs.getInt("selected_radius_km", 5)
    }

    private fun savePersistentData() {
        val prefs = getSharedPreferences("WanderAIPrefs", Context.MODE_PRIVATE)
        val editor = prefs.edit()
        val arr = JSONArray()
        savedTripsList.forEach { arr.put(it) }
        editor.putString("saved_trips", arr.toString())
        if (currentItineraryData != null) {
            editor.putString("current_itinerary", currentItineraryData.toString())
        }
        editor.putString("ollama_host", ollamaHost)
        editor.putString("ollama_model", activeOllamaModel)
        editor.putInt("selected_radius_km", selectedRadiusKm)
        editor.apply()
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

        val statusIndicator = TextView(this).apply {
            id = aiStatusIndicatorId
            text = "● Checking..."
            textSize = 9f
            setTextColor(Color.parseColor("#94A3B8"))
            typeface = Typeface.DEFAULT_BOLD
            setPadding(toPx(8), toPx(4), toPx(8), toPx(4))
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#1E293B"))
                cornerRadius = toPx(12).toFloat()
            }
        }
        bar.addView(statusIndicator)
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
        }
        
        contentArea.addView(view)
        bottomNavContainer.visibility = if (screen.name.startsWith("AUTH")) View.GONE else View.VISIBLE
        topAppBar.visibility = if (screen.name.startsWith("AUTH")) View.GONE else View.VISIBLE
    }

    // --- AUTHENTICATION SCREENS ---

    private fun buildLoginScreenLayout(): View {
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(toPx(32), toPx(24), toPx(32), toPx(24))
        }

        layout.addView(TextView(this).apply {
            text = "Welcome Back"
            textSize = 28f
            setTextColor(Color.parseColor(COLOR_TEXT_MAIN))
            typeface = Typeface.DEFAULT_BOLD
            setPadding(0, 0, 0, toPx(8))
        })
        layout.addView(TextView(this).apply {
            text = "Sign in to plan your next adventure"
            textSize = 14f
            setTextColor(Color.parseColor(COLOR_TEXT_MUTED))
            setPadding(0, 0, 0, toPx(48))
        })

        if (!isFirebaseAvailable) {
            layout.addView(createWarningBox("Cloud services unavailable. Operating in local mode."))
        }

        val etEmail = createRoundedEditText("Email Address")
        layout.addView(etEmail)
        val etPass = createRoundedEditText("Password", isPassword = true)
        layout.addView(etPass)

        val btnLogin = createPrimaryButton("SIGN IN") {
            val email = etEmail.text.toString().trim()
            val pass = etPass.text.toString().trim()
            if (validateLogin(email, pass)) {
                if (isFirebaseAvailable && auth != null) {
                    auth!!.signInWithEmailAndPassword(email, pass).addOnCompleteListener { task ->
                        if (task.isSuccessful) navigateTo(Screen.HOME)
                        else showToast("Login failed.")
                    }
                } else {
                    navigateTo(Screen.HOME)
                }
            }
        }
        layout.addView(btnLogin)

        val btnGuest = createSecondaryButton("CONTINUE AS GUEST") { navigateTo(Screen.HOME) }
        layout.addView(btnGuest)

        layout.addView(TextView(this).apply {
            text = "Create an account"
            textSize = 14f
            setTextColor(Color.parseColor(COLOR_PRIMARY))
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            setPadding(0, toPx(24), 0, 0)
            setOnClickListener { navigateTo(Screen.AUTH_SIGNUP) }
        })

        return layout
    }

    private fun buildSignUpScreenLayout(): View {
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
            setPadding(0, 0, 0, toPx(32))
        })

        val etName = createRoundedEditText("Full Name")
        layout.addView(etName)
        val etEmail = createRoundedEditText("Email Address")
        layout.addView(etEmail)
        val etPass = createRoundedEditText("Password", isPassword = true)
        layout.addView(etPass)

        val btnSignup = createPrimaryButton("CREATE ACCOUNT") {
            val name = etName.text.toString().trim()
            val email = etEmail.text.toString().trim()
            val pass = etPass.text.toString().trim()
            if (validateSignUp(name, email, pass, pass)) {
                if (isFirebaseAvailable && auth != null) {
                    auth!!.createUserWithEmailAndPassword(email, pass).addOnCompleteListener { task ->
                        if (task.isSuccessful) {
                            auth!!.currentUser?.updateProfile(UserProfileChangeRequest.Builder().setDisplayName(name).build())
                                ?.addOnCompleteListener { navigateTo(Screen.HOME) }
                        } else showToast("Registration failed.")
                    }
                } else navigateTo(Screen.HOME)
            }
        }
        layout.addView(btnSignup)

        return layout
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
        
        val userGreeting = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, -2, 1f)
            val name = if (isFirebaseAvailable) auth?.currentUser?.displayName ?: "Explorer" else "Explorer"
            addView(TextView(this@MainActivity).apply { text = "Hello, $name!"; textSize = 22f; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.parseColor(COLOR_TEXT_MAIN)) })
            addView(TextView(this@MainActivity).apply { text = "Where to next?"; textSize = 14f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)) })
        }
        header.addView(userGreeting)
        
        val avatar = createCircularIcon(if (isFirebaseAvailable) auth?.currentUser?.displayName?.take(1) ?: "E" else "E", COLOR_PRIMARY_LIGHT, Color.parseColor(COLOR_PRIMARY), toPx(44))
        header.addView(avatar)
        container.addView(header)

        val quickActions = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, 0, 0, toPx(24))
            
            val action1 = createActionCard("⚡ Quick Plan", "Start a new trip", "#0D9488") { navigateTo(Screen.PLANNER) }
            val action2 = createActionCard("🤖 AI Chat", "Ask travel questions", "#8B5CF6") { navigateTo(Screen.CHAT) }
            
            addView(action1)
            addView(View(this@MainActivity).apply { layoutParams = LinearLayout.LayoutParams(toPx(12), 1) })
            addView(action2)
        }
        container.addView(quickActions)

        container.addView(TextView(this).apply { text = "Recent Trips"; textSize = 17f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, 0, 0, toPx(12)); setTextColor(Color.parseColor(COLOR_TEXT_MAIN)) })
        
        if (savedTripsList.isEmpty()) {
            container.addView(createEmptyState("No trips planned yet."))
        } else {
            savedTripsList.take(3).forEach { trip ->
                container.addView(createTripCard(trip))
            }
        }

        scroller.addView(container)
        return scroller
    }

    private fun buildExploreScreenLayout(): View {
        val layout = LinearLayout(this).apply { 
            orientation = LinearLayout.VERTICAL
            setPadding(toPx(16), toPx(16), toPx(16), toPx(16))
        }
        layout.addView(TextView(this).apply { text = "Discover Destinations"; textSize = 22f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, 0, 0, toPx(16)) })
        
        val searchBox = createRoundedEditText("Search places, hotels...")
        layout.addView(searchBox)

        val categories = listOf("Trending", "Beaches", "Mountains", "Cultural", "Adventure")
        val catScroll = HorizontalScrollView(this).apply { 
            val inner = LinearLayout(this@MainActivity).apply { orientation = LinearLayout.HORIZONTAL; setPadding(0, toPx(8), 0, toPx(16)) }
            categories.forEach { cat ->
                inner.addView(createBadge(cat, "#F1F5F9", "#64748B"))
            }
            addView(inner)
        }
        layout.addView(catScroll)

        layout.addView(createFeaturedPlaceCard("Kyoto, Japan", "Experience ancient tradition & beauty", "4.9"))
        layout.addView(createFeaturedPlaceCard("Santorini, Greece", "Iconic blue domes and sunsets", "4.8"))
        
        return layout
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

        // Locations & GPS Button
        layout.addView(createLabel("Starting From"))
        val etStart = createRoundedEditText("Chennai").apply { setText(startingLocation) }
        layout.addView(etStart)

        val btnGpsLocation = createSecondaryButton("📍 Use Current GPS Location") {
            requestLocationAndUpdateUI { addr ->
                etStart.setText(addr)
                startingLocation = addr
            }
        }
        layout.addView(btnGpsLocation)

        layout.addView(createLabel("Destination"))
        val etDest = createRoundedEditText("Goa").apply { setText(destination) }
        layout.addView(etDest)

        // Search Radius Options
        layout.addView(createLabel("Nearby Search Radius"))
        val radiusRow = createChoiceRow(
            listOf("2 km", "5 km", "10 km", "20 km"),
            listOf("📍", "🚗", "🚌", "🗺️"),
            "${selectedRadiusKm} km"
        ) { choice ->
            selectedRadiusKm = choice.replace(" km", "").toIntOrNull() ?: 5
            savePersistentData()
        }
        layout.addView(radiusRow)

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

        layout.addView(createLabel("Traveling as"))
        val companionRow = createChoiceRow(listOf("Solo", "Couple", "Friends", "Family"), listOf("👤", "💑", "👯", "👨‍👩‍👧"), travelCompanion) { travelCompanion = it }
        layout.addView(companionRow)

        // Preferences
        layout.addView(createLabel("Interests"))
        val etInterests = createRoundedEditText("Adventure, Nature, Food").apply { setText(interestsStr) }
        layout.addView(etInterests)

        layout.addView(createLabel("Budget Style"))
        val budgetRow = createChoiceRow(listOf("Budget", "Moderate", "Premium"), listOf("🪙", "💵", "💎"), budgetPreference) { budgetPreference = it }
        layout.addView(budgetRow)

        val btnGenerate = createPrimaryButton("GENERATE SMART ITINERARY") {
            startingLocation = etStart.text.toString()
            destination = etDest.text.toString()
            travelDays = etDays.text.toString().toIntOrNull() ?: 3
            numberOfTravelers = etPeople.text.toString().toIntOrNull() ?: 1
            interestsStr = etInterests.text.toString()
            
            generateItinerary()
        }
        layout.addView(btnGenerate)

        scroller.addView(layout)
        return scroller
    }

    private fun generateItinerary() {
        val loadingLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER
            setPadding(toPx(32), toPx(32), toPx(32), toPx(32))
            addView(ProgressBar(this@MainActivity))
            addView(TextView(this@MainActivity).apply { text = "WanderAI is thinking..."; textSize = 16f; setPadding(0, toPx(16), 0, 0); typeface = Typeface.DEFAULT_BOLD })
            addView(TextView(this@MainActivity).apply { text = "Detecting AI model and searching nearby place data..."; textSize = 12f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)); gravity = Gravity.CENTER })
        }
        contentArea.removeAllViews()
        contentArea.addView(loadingLayout)

        Thread {
            val nearbyPlacesJson = JSONArray()
            if (currentLat != null && currentLon != null) {
                val latch = CountDownLatch(1)
                fetchNearbyPlaces(currentLat!!, currentLon!!, selectedRadiusKm) { places ->
                    for (i in 0 until places.length()) nearbyPlacesJson.put(places.getJSONObject(i))
                    latch.countDown()
                }
                try { latch.await(5, TimeUnit.SECONDS) } catch (e: Exception) {}
            }

            val latchModel = CountDownLatch(1)
            detectAndSelectOllamaModel { _, _, _ ->
                latchModel.countDown()
            }
            try { latchModel.await(4, TimeUnit.SECONDS) } catch (e: Exception) {}

            val sysPrompt = """
                You are WanderAI, an expert travel planner. Generate a detailed travel itinerary in raw valid JSON format only.
                Do not include markdown code block backticks (e.g. no ```json). Return ONLY valid JSON matching this schema:
                {
                  "id": "${System.currentTimeMillis()}",
                  "destination": "$destination",
                  "days": $travelDays,
                  "budget": "$budgetPreference",
                  "hiddenGems": [
                    { "name": "Place Name", "why": "Description of why it is special" }
                  ],
                  "schedule": [
                    {
                      "theme": "Day Theme",
                      "activities": [
                        { "time": "09:00 AM", "activity": "Activity description", "location": "Location Name" },
                        { "time": "02:00 PM", "activity": "Activity description", "location": "Location Name" },
                        { "time": "07:00 PM", "activity": "Evening activity", "location": "Location Name" }
                      ]
                    }
                  ]
                }
            """.trimIndent()

            val userPrompt = """
                Plan a $travelDays-day trip from $startingLocation to $destination for $numberOfTravelers traveler(s) ($travelCompanion).
                Interests: $interestsStr. Budget style: $budgetPreference. Food preference: $foodPreference. Transport: $transportPreference. Stay preference: $stayPreference.
                ${if (nearbyPlacesJson.length() > 0) "Nearby Real Places Context:\n$nearbyPlacesJson" else ""}
            """.trimIndent()

            try {
                val payload = JSONObject().apply {
                    put("model", activeOllamaModel)
                    put("stream", false)
                    put("format", "json")
                    put("messages", JSONArray().apply {
                        put(JSONObject().apply { put("role", "system"); put("content", sysPrompt) })
                        put(JSONObject().apply { put("role", "user"); put("content", userPrompt) })
                    })
                }

                val mediaType = "application/json; charset=utf-8".toMediaType()
                val reqBody = payload.toString().toRequestBody(mediaType)
                val request = Request.Builder()
                    .url("$ollamaHost/api/chat")
                    .post(reqBody)
                    .build()

                val response = okHttpClient.newCall(request).execute()
                val body = response.body?.string()

                if (response.isSuccessful && !body.isNullOrEmpty()) {
                    val jsonRes = JSONObject(body)
                    val content = jsonRes.optJSONObject("message")?.optString("content", "")
                        ?: jsonRes.optString("response", "")

                    val cleanJson = content.trim().removePrefix("```json").removePrefix("```").removeSuffix("```").trim()
                    currentItineraryData = JSONObject(cleanJson)
                    savePersistentData()
                    Handler(Looper.getMainLooper()).post { navigateTo(Screen.RESULTS) }
                } else {
                    Handler(Looper.getMainLooper()).post {
                        showToast("Ollama AI server unavailable at $ollamaHost. Using smart itinerary template.")
                        currentItineraryData = createMockItinerary(nearbyPlacesJson)
                        navigateTo(Screen.RESULTS)
                    }
                }
            } catch (e: Exception) {
                Log.e(TAG, "Ollama generation error", e)
                Handler(Looper.getMainLooper()).post {
                    showToast("Connecting to local AI ($ollamaHost) failed: ${e.message}")
                    currentItineraryData = createMockItinerary(nearbyPlacesJson)
                    navigateTo(Screen.RESULTS)
                }
            }
        }.start()
    }

    private fun buildItineraryResultLayout(): View {
        val data = currentItineraryData ?: return createEmptyState("No plan found.")
        val scroller = NestedScrollView(this).apply { isFillViewport = true }
        val layout = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(toPx(16), toPx(16), toPx(16), toPx(32)) }

        layout.addView(TextView(this).apply { text = "Your Trip to ${data.optString("destination")}"; textSize = 24f; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.parseColor(COLOR_PRIMARY)) })
        layout.addView(TextView(this).apply { text = "${data.optString("days")} Days | ${data.optString("budget")} Plan"; textSize = 14f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)); setPadding(0, 0, 0, toPx(16)) })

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

        val schedule = data.optJSONArray("schedule")
        if (schedule != null) {
            for (i in 0 until schedule.length()) {
                layout.addView(createDaySection(i + 1, schedule.getJSONObject(i)))
            }
        }

        val btnSave = createPrimaryButton("SAVE THIS TRIP") {
            if (!savedTripsList.any { it.optString("id") == data.optString("id") }) {
                savedTripsList.add(data)
                savePersistentData()
                showToast("Trip saved successfully!")
            }
            navigateTo(Screen.TRIPS)
        }
        layout.addView(btnSave)
        
        val btnShare = createSecondaryButton("SHARE AS PDF") { showToast("PDF Generation coming soon!") }
        layout.addView(btnShare)

        scroller.addView(layout)
        return scroller
    }

    private fun buildProfileScreenLayout(): View {
        val layout = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(toPx(20), toPx(24), toPx(20), toPx(24)); gravity = Gravity.CENTER_HORIZONTAL }
        
        val name = if (isFirebaseAvailable) auth?.currentUser?.displayName ?: "Explorer" else "Explorer"
        val email = if (isFirebaseAvailable) auth?.currentUser?.email ?: "local@wanderai.app" else "local@wanderai.app"
        
        layout.addView(createCircularIcon(name.take(1), COLOR_PRIMARY_LIGHT, Color.parseColor(COLOR_PRIMARY), toPx(80)))
        layout.addView(TextView(this).apply { text = name; textSize = 22f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, toPx(12), 0, 0) })
        layout.addView(TextView(this).apply { text = email; textSize = 14f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)); setPadding(0, 0, 0, toPx(24)) })
        
        val stats = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; layoutParams = LinearLayout.LayoutParams(-1, -2); setPadding(0, 0, 0, toPx(24)) }
        stats.addView(createTripStat(savedTripsList.size, "Trips"))
        stats.addView(createTripStat(12, "Countries"))
        stats.addView(createTripStat(45, "Check-ins"))
        layout.addView(stats)

        layout.addView(createProfileSectionHeader("ACCOUNT SETTINGS"))
        layout.addView(createPrefLine("Theme", "System (Teal)"))
        layout.addView(createPrefLine("AI Engine", "Ollama ($activeOllamaModel)"))
        layout.addView(createPrefLine("Search Radius", "${selectedRadiusKm} km"))

        val hostLine = createPrefLine("Ollama Host", ollamaHost)
        hostLine.isClickable = true
        hostLine.setOnClickListener {
            showHostInputDialog()
        }
        layout.addView(hostLine)

        layout.addView(View(this).apply { layoutParams = LinearLayout.LayoutParams(-1, toPx(32)) })
        layout.addView(createSecondaryButton("SIGN OUT", Color.parseColor("#EF4444")) {
            if (isFirebaseAvailable) auth?.signOut()
            navigateTo(Screen.AUTH_LOGIN)
        })

        return layout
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

    private fun buildChatScreenLayout(): View {
        val layout = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(toPx(16), toPx(16), toPx(16), toPx(16)) }
        layout.addView(TextView(this).apply { text = "Travel AI Assistant ($activeOllamaModel)"; textSize = 18f; typeface = Typeface.DEFAULT_BOLD; setPadding(0, 0, 0, toPx(12)) })
        
        val chatScroller = NestedScrollView(this).apply { layoutParams = LinearLayout.LayoutParams(-1, 0, 1f) }
        val chatHistoryLayout = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        
        if (chatHistory.isEmpty()) {
            chatHistoryLayout.addView(createChatMessage("Hello! I'm your WanderAI assistant powered by Ollama ($activeOllamaModel). Ask me anything about your trip to $destination!", false))
        } else {
            chatHistory.forEach { chatHistoryLayout.addView(createChatMessage(it.first, it.second)) }
        }
        
        chatScroller.addView(chatHistoryLayout)
        layout.addView(chatScroller)
        
        val inputArea = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; setPadding(0, toPx(12), 0, 0); gravity = Gravity.CENTER_VERTICAL }
        val etMsg = createRoundedEditText("Ask me about places...").apply { layoutParams = LinearLayout.LayoutParams(0, -2, 1f) }
        val btnSend = Button(this).apply { text = "➤"; setTextColor(Color.WHITE); background = GradientDrawable().apply { setColor(Color.parseColor(COLOR_PRIMARY)); shape = GradientDrawable.OVAL }; layoutParams = LinearLayout.LayoutParams(toPx(48), toPx(48)); setPadding(0,0,0,0) }
        
        btnSend.setOnClickListener {
            val msg = etMsg.text.toString().trim()
            if (msg.isNotEmpty()) {
                chatHistory.add(msg to true)
                chatHistoryLayout.addView(createChatMessage(msg, true))
                etMsg.setText("")
                
                Thread {
                    try {
                        val payload = JSONObject().apply {
                            put("model", activeOllamaModel)
                            put("stream", false)
                            put("messages", JSONArray().apply {
                                put(JSONObject().apply { put("role", "system"); put("content", "You are a helpful travel assistant.") })
                                put(JSONObject().apply { put("role", "user"); put("content", msg) })
                            })
                        }
                        val mediaType = "application/json; charset=utf-8".toMediaType()
                        val reqBody = payload.toString().toRequestBody(mediaType)
                        val request = Request.Builder()
                            .url("$ollamaHost/api/chat")
                            .post(reqBody)
                            .build()

                        val response = okHttpClient.newCall(request).execute()
                        val body = response.body?.string()

                        if (response.isSuccessful && !body.isNullOrEmpty()) {
                            val jsonRes = JSONObject(body)
                            val reply = jsonRes.optJSONObject("message")?.optString("content", "")
                                ?: "I am ready to help you plan your travel!"
                            Handler(Looper.getMainLooper()).post {
                                chatHistory.add(reply to false)
                                chatHistoryLayout.addView(createChatMessage(reply, false))
                            }
                        } else {
                            val fallback = "I'd suggest checking out local spots in $destination! How else can I assist your itinerary?"
                            Handler(Looper.getMainLooper()).post {
                                chatHistory.add(fallback to false)
                                chatHistoryLayout.addView(createChatMessage(fallback, false))
                            }
                        }
                    } catch (e: Exception) {
                        val fallback = "Great travel question! Make sure to check local attraction timings for $destination."
                        Handler(Looper.getMainLooper()).post {
                            chatHistory.add(fallback to false)
                            chatHistoryLayout.addView(createChatMessage(fallback, false))
                        }
                    }
                }.start()
            }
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
    private fun validateLogin(e: String, p: String) = e.isNotEmpty() && p.length >= 6
    private fun validateSignUp(n: String, e: String, p1: String, p2: String) = n.isNotEmpty() && validateLogin(e, p1) && p1 == p2
    private fun firebaseAuthWithGoogle(id: String) { auth?.signInWithCredential(GoogleAuthProvider.getCredential(id, null))?.addOnCompleteListener { if (it.isSuccessful) navigateTo(Screen.HOME) } }
    private fun toggleNavigationDrawerMenu() { if (isDrawerOpen) { if (drawerLayoutContainer.childCount > 1) drawerLayoutContainer.removeViewAt(1); isDrawerOpen = false } else { val overlay = FrameLayout(this).apply { setBackgroundColor(Color.parseColor("#99000000")); setOnClickListener { toggleNavigationDrawerMenu() } }; val menu = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; layoutParams = FrameLayout.LayoutParams(toPx(280), -1, Gravity.START); setBackgroundColor(Color.WHITE); addView(LinearLayout(this@MainActivity).apply { setBackgroundColor(Color.parseColor(COLOR_PRIMARY)); setPadding(toPx(16), toPx(40), toPx(16), toPx(20)); addView(TextView(this@MainActivity).apply { text = "WanderAI"; textSize = 22f; setTextColor(Color.WHITE); typeface = Typeface.DEFAULT_BOLD }) }); listOf("Home" to Screen.HOME, "My Trips" to Screen.TRIPS, "Planner" to Screen.PLANNER, "Profile" to Screen.PROFILE, "AI Bot" to Screen.CHAT).forEach { i -> addView(TextView(this@MainActivity).apply { text = i.first; setPadding(toPx(20), toPx(18), toPx(20), toPx(18)); setOnClickListener { toggleNavigationDrawerMenu(); navigateTo(i.second) } }) } }; overlay.addView(menu); drawerLayoutContainer.addView(overlay); isDrawerOpen = true } }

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

    private fun createFeaturedPlaceCard(n: String, d: String, r: String) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL; setPadding(0, 0, 0, toPx(20))
        val img = View(this@MainActivity).apply { layoutParams = LinearLayout.LayoutParams(-1, toPx(160)); background = GradientDrawable().apply { setColor(Color.parseColor("#E2E8F0")); cornerRadius = toPx(16).toFloat() } }
        addView(img)
        addView(LinearLayout(this@MainActivity).apply {
            orientation = LinearLayout.HORIZONTAL; setPadding(0, toPx(8), 0, 0)
            addView(TextView(this@MainActivity).apply { text = n; typeface = Typeface.DEFAULT_BOLD; layoutParams = LinearLayout.LayoutParams(0, -2, 1f) })
            addView(TextView(this@MainActivity).apply { text = "⭐ $r"; setTextColor(Color.parseColor(COLOR_ACCENT)); typeface = Typeface.DEFAULT_BOLD })
        })
        addView(TextView(this@MainActivity).apply { text = d; textSize = 13f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)) })
    }

    private fun createEmptyState(m: String) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(0, toPx(40), 0, toPx(40))
        addView(TextView(this@MainActivity).apply { text = "📭"; textSize = 40f })
        addView(TextView(this@MainActivity).apply { text = m; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)); setPadding(0, toPx(12), 0, 0) })
    }

    private fun createDaySection(d: Int, s: JSONObject) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL; setPadding(0, toPx(16), 0, 0)
        addView(TextView(this@MainActivity).apply { text = "Day $d: ${s.optString("theme", "Exploration")}"; typeface = Typeface.DEFAULT_BOLD; textSize = 15f; setTextColor(Color.parseColor(COLOR_TEXT_MAIN)) })
        
        val items = s.optJSONArray("activities")
        if (items != null) {
            for (j in 0 until items.length()) {
                val item = items.getJSONObject(j)
                addView(LinearLayout(this@MainActivity).apply {
                    orientation = LinearLayout.HORIZONTAL; setPadding(toPx(8), toPx(12), 0, 0)
                    addView(TextView(this@MainActivity).apply { text = "•"; setPadding(0, 0, toPx(8), 0) })
                    addView(LinearLayout(this@MainActivity).apply {
                        orientation = LinearLayout.VERTICAL
                        addView(TextView(this@MainActivity).apply { text = item.optString("time") + ": " + item.optString("activity"); typeface = Typeface.DEFAULT_BOLD; textSize = 13f })
                        addView(TextView(this@MainActivity).apply { text = item.optString("location"); textSize = 12f; setTextColor(Color.parseColor(COLOR_TEXT_MUTED)) })
                    })
                })
            }
        }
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

    private fun createMockItinerary(places: JSONArray = JSONArray()) = JSONObject().apply {
        put("id", System.currentTimeMillis().toString())
        put("destination", destination); put("days", travelDays); put("budget", budgetPreference)

        val gems = JSONArray()
        if (places.length() > 0) {
            for (i in 0 until minOf(places.length(), 3)) {
                val p = places.getJSONObject(i)
                gems.put(JSONObject().apply {
                    put("name", p.optString("name"))
                    put("why", "Real place fetched via OpenStreetMap (${p.optString("distance")})")
                })
            }
        } else {
            gems.put(JSONObject().apply { put("name", "Local Spice & Craft Market"); put("why", "Authentic flavors & handcrafted souvenirs without crowds") })
        }
        put("hiddenGems", gems)

        put("schedule", JSONArray().apply {
            for (i in 1..travelDays) put(JSONObject().apply {
                put("theme", "Exploring the city & culture")
                put("activities", JSONArray().apply {
                    val act1Name = if (places.length() > 0) places.getJSONObject(0).optString("name") else "City Center Walk"
                    val act2Name = if (places.length() > 1) places.getJSONObject(1).optString("name") else "Historic Site Visit"
                    put(JSONObject().apply { put("time", "09:00 AM"); put("activity", "Morning Sightseeing at $act1Name"); put("location", destination) })
                    put(JSONObject().apply { put("time", "02:00 PM"); put("activity", "Afternoon Exploration of $act2Name"); put("location", destination) })
                    put(JSONObject().apply { put("time", "07:00 PM"); put("activity", "Evening Local Dining & Culture"); put("location", destination) })
                })
            })
        })
    }
}
