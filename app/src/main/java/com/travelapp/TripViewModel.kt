package com.travelapp

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class TripViewModel : ViewModel() {
    private val _uiState = MutableStateFlow<UiState>(UiState.Idle)
    val uiState: StateFlow<UiState> = _uiState.asStateFlow()

    private var generationJob: Job? = null

    fun generateTrip(context: Context, request: TripRequest) {
        _uiState.value = UiState.Loading
        generationJob = viewModelScope.launch {
            val repository = TripRepository(context)
            val result = repository.generateTrip(request)
            if (result.isSuccess) {
                val trip = result.getOrThrow()
                _uiState.value = UiState.Success(trip)
            } else {
                val err = result.exceptionOrNull()?.message ?: "Unknown generation error"
                _uiState.value = UiState.Error(err)
            }
        }
    }

    fun cancelGeneration() {
        generationJob?.cancel()
        _uiState.value = UiState.Idle
    }

    fun resetState() {
        _uiState.value = UiState.Idle
    }
}
