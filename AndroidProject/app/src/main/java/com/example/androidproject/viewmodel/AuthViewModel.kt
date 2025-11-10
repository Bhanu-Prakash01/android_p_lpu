package com.example.androidproject.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.androidproject.data.ApiService
import com.example.androidproject.data.AuthResponse
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

sealed class AuthState {
    object Idle : AuthState()
    object Loading : AuthState()
    data class Success(val authResponse: AuthResponse) : AuthState()
    data class Error(val message: String) : AuthState()
}

class AuthViewModel : ViewModel() {
    private val _authState = MutableStateFlow<AuthState>(AuthState.Idle)
    val authState: StateFlow<AuthState> = _authState

    fun login(email: String, password: String) {
        _authState.value = AuthState.Loading
        ApiService.login(email, password) { response, error ->
            if (response != null) {
                _authState.value = AuthState.Success(response)
            } else {
                _authState.value = AuthState.Error(error ?: "Login failed")
            }
        }
    }

    fun register(email: String, password: String, name: String?) {
        _authState.value = AuthState.Loading
        ApiService.register(email, password, name) { response, error ->
            if (response != null) {
                _authState.value = AuthState.Success(response)
            } else {
                _authState.value = AuthState.Error(error ?: "Registration failed")
            }
        }
    }

    fun resetState() {
        _authState.value = AuthState.Idle
    }
}