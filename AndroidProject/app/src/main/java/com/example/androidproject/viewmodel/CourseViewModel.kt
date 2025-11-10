package com.example.androidproject.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.androidproject.data.ApiService
import com.example.androidproject.data.Course
import com.example.androidproject.data.User
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

sealed class CourseState {
    object Idle : CourseState()
    object Loading : CourseState()
    data class CoursesLoaded(val courses: List<Course>) : CourseState()
    data class CourseLoaded(val course: Course) : CourseState()
    data class ProfileLoaded(val user: User) : CourseState()
    data class Error(val message: String) : CourseState()
}

class CourseViewModel : ViewModel() {
    private val _courseState = MutableStateFlow<CourseState>(CourseState.Idle)
    val courseState: StateFlow<CourseState> = _courseState

    fun loadCourses(token: String) {
        _courseState.value = CourseState.Loading
        ApiService.getCourses(token) { courses, error ->
            if (courses != null) {
                _courseState.value = CourseState.CoursesLoaded(courses)
            } else {
                _courseState.value = CourseState.Error(error ?: "Failed to load courses")
            }
        }
    }

    fun loadCourse(id: Int, token: String) {
        _courseState.value = CourseState.Loading
        ApiService.getCourse(id, token) { course, error ->
            if (course != null) {
                _courseState.value = CourseState.CourseLoaded(course)
            } else {
                _courseState.value = CourseState.Error(error ?: "Failed to load course")
            }
        }
    }

    fun loadProfile(token: String) {
        _courseState.value = CourseState.Loading
        ApiService.getUserProfile(token) { user, error ->
            if (user != null) {
                _courseState.value = CourseState.ProfileLoaded(user)
            } else {
                _courseState.value = CourseState.Error(error ?: "Failed to load profile")
            }
        }
    }

    fun resetState() {
        _courseState.value = CourseState.Idle
    }
}