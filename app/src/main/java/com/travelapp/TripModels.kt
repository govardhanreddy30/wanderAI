package com.travelapp

import org.json.JSONArray
import org.json.JSONObject

data class TripRequest(
    val startingLocation: String,
    val destination: String,
    val startDate: String,
    val endDate: String,
    val travelers: Int,
    val budget: String,
    val interests: String,
    val travelStyle: String
)

data class Activity(
    val time: String,
    val name: String,
    val description: String,
    val location: String,
    val estimatedCost: String
)

data class Day(
    val day: Int,
    val title: String,
    val activities: List<Activity>
)

data class Trip(
    val destination: String,
    val summary: String,
    val estimatedCost: String,
    val days: List<Day>,
    val tips: List<String>
) {
    fun toJSONObject(): JSONObject {
        return JSONObject().apply {
            put("destination", destination)
            put("summary", summary)
            put("estimatedCost", estimatedCost)
            val daysArr = JSONArray()
            days.forEach { d ->
                val dayObj = JSONObject().apply {
                    put("day", d.day)
                    put("title", d.title)
                    val actArr = JSONArray()
                    d.activities.forEach { a ->
                        actArr.put(JSONObject().apply {
                            put("time", a.time)
                            put("name", a.name)
                            put("description", a.description)
                            put("location", a.location)
                            put("estimatedCost", a.estimatedCost)
                        })
                    }
                    put("activities", actArr)
                }
                daysArr.put(dayObj)
            }
            put("days", daysArr)
            val tipsArr = JSONArray()
            tips.forEach { tipsArr.put(it) }
            put("tips", tipsArr)
        }
    }

    companion object {
        fun fromJSONObject(json: JSONObject): Trip {
            val dest = json.optString("destination", "Trip")
            val summary = json.optString("summary", json.optString("budgetAdvice", ""))
            val cost = json.optString("estimatedCost", "₹15,000")
            val daysList = mutableListOf<Day>()
            val daysArr = json.optJSONArray("daysList") ?: json.optJSONArray("days")
            if (daysArr != null) {
                for (i in 0 until daysArr.length()) {
                    val dObj = daysArr.getJSONObject(i)
                    val dayNum = dObj.optInt("day", i + 1)
                    val title = dObj.optString("title", dObj.optString("theme", "Day $dayNum"))
                    val actsList = mutableListOf<Activity>()

                    val stopsArr = dObj.optJSONArray("stops") ?: dObj.optJSONArray("activities")
                    if (stopsArr != null) {
                        for (j in 0 until stopsArr.length()) {
                            val aObj = stopsArr.getJSONObject(j)
                            actsList.add(Activity(
                                time = aObj.optString("startTime", aObj.optString("time", "09:00 AM")),
                                name = aObj.optString("name", aObj.optString("activity", "Activity")),
                                description = aObj.optString("description", ""),
                                location = aObj.optString("location", dest),
                                estimatedCost = aObj.optString("entryFee", aObj.optString("estimatedCost", "Free"))
                            ))
                        }
                    } else {
                        listOf("morning", "afternoon", "evening").forEach { slotKey ->
                            val slot = dObj.optJSONObject(slotKey)
                            if (slot != null) {
                                actsList.add(Activity(
                                    time = slot.optString("time", "09:00 AM"),
                                    name = slot.optString("activity", "Sightseeing"),
                                    description = slot.optString("description", ""),
                                    location = slot.optString("location", dest),
                                    estimatedCost = slot.optString("entryFee", "Free")
                                ))
                            }
                        }
                    }
                    daysList.add(Day(dayNum, title, actsList))
                }
            }
            val tipsList = mutableListOf<String>()
            val tipsArr = json.optJSONArray("travelTips") ?: json.optJSONArray("tips")
            if (tipsArr != null) {
                for (i in 0 until tipsArr.length()) {
                    tipsList.add(tipsArr.optString(i))
                }
            }
            val safetyArr = json.optJSONArray("safetyTips")
            if (safetyArr != null) {
                for (i in 0 until safetyArr.length()) {
                    tipsList.add("🛡️ " + safetyArr.optString(i))
                }
            }
            return Trip(dest, summary, cost, daysList, tipsList)
        }
    }
}

sealed class UiState {
    object Idle : UiState()
    object Loading : UiState()
    data class Success(val trip: Trip) : UiState()
    data class Error(val message: String) : UiState()
}
