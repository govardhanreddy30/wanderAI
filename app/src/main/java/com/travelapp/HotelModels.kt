package com.travelapp

import org.json.JSONArray
import org.json.JSONObject

data class HotelSearchRequest(
    val destination: String,
    val checkInDate: String,
    val checkOutDate: String,
    val adults: Int = 2,
    val rooms: Int = 1,
    val budgetCategory: String = "Moderate"
)

data class OtaPriceComparison(
    val vendorName: String,
    val priceInr: Int,
    val bookingUrl: String
)

data class HotelResult(
    val id: String,
    val name: String,
    val address: String,
    val distanceKm: Double,
    val rating: Double,
    val category: String,
    val pricePerNightInr: Int,
    val totalPriceInr: Int,
    val imageUrl: String,
    val bookingUrl: String,
    val otaComparisons: List<OtaPriceComparison> = emptyList(),
    val isLivePrice: Boolean = true
) {
    fun toJSONObject(): JSONObject {
        return JSONObject().apply {
            put("id", id)
            put("name", name)
            put("address", address)
            put("distanceKm", distanceKm)
            put("rating", rating)
            put("category", category)
            put("pricePerNightInr", pricePerNightInr)
            put("totalPriceInr", totalPriceInr)
            put("imageUrl", imageUrl)
            put("bookingUrl", bookingUrl)
            put("isLivePrice", isLivePrice)
            val otaArr = JSONArray()
            otaComparisons.forEach { ota ->
                otaArr.put(JSONObject().apply {
                    put("vendorName", ota.vendorName)
                    put("priceInr", ota.priceInr)
                    put("bookingUrl", ota.bookingUrl)
                })
            }
            put("otaComparisons", otaArr)
        }
    }

    companion object {
        fun fromJSONObject(json: JSONObject): HotelResult {
            val otaList = mutableListOf<OtaPriceComparison>()
            val otaArr = json.optJSONArray("otaComparisons")
            if (otaArr != null) {
                for (i in 0 until otaArr.length()) {
                    val o = otaArr.getJSONObject(i)
                    otaList.add(OtaPriceComparison(
                        vendorName = o.optString("vendorName", "OTA"),
                        priceInr = o.optInt("priceInr", 0),
                        bookingUrl = o.optString("bookingUrl", "")
                    ))
                }
            }
            return HotelResult(
                id = json.optString("id", System.currentTimeMillis().toString()),
                name = json.optString("name", "Hotel"),
                address = json.optString("address", ""),
                distanceKm = json.optDouble("distanceKm", 1.5),
                rating = json.optDouble("rating", 4.5),
                category = json.optString("category", "Hotel"),
                pricePerNightInr = json.optInt("pricePerNightInr", 2500),
                totalPriceInr = json.optInt("totalPriceInr", 5000),
                imageUrl = json.optString("imageUrl", "https://images.unsplash.com/photo-1566073771259-6a8506099945"),
                bookingUrl = json.optString("bookingUrl", ""),
                otaComparisons = otaList,
                isLivePrice = json.optBoolean("isLivePrice", true)
            )
        }
    }
}
