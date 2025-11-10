package com.example.androidproject.data

import com.google.gson.annotations.SerializedName

data class User(
    val id: Int,
    val email: String,
    val name: String?,
    val role: String?,
    val token: String?,
    val stats: UserStats?
)

data class UserStats(
    val enrolled: Int,
    val completed: Int
)

data class AuthRequest(
    val email: String,
    val password: String,
    val name: String? = null
)

data class AuthResponse(
    val id: Int,
    val email: String,
    val name: String?,
    val token: String
)

data class Course(
    val id: Int,
    val title: String,
    val description: String?,
    val instructor: String?,
    val category: String?,
    val published: Boolean?,
    val created_by: Int?,
    val created_at: String?,
    val lessons: List<Lesson>?
)

data class Lesson(
    val id: Int,
    val course_id: Int,
    val title: String,
    val content: String?,
    val asset_url: String?,
    val order_index: Int?,
    val download_count: Int?,
    val created_at: String?
)

data class Enrollment(
    val user_id: Int,
    val course_id: Int,
    val status: String,
    val completed_at: String?
)

data class CoursesResponse(
    val items: List<Course>?,
    val page: Int?,
    val limit: Int?
)