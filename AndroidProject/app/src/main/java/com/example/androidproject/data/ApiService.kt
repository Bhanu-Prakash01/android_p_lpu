package com.example.androidproject.data

import retrofit2.Call
import retrofit2.Callback
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.*

interface ApiInterface {
    @FormUrlEncoded
    @POST("auth/login")
    fun login(@Field("email") email: String, @Field("password") password: String): Call<AuthResponse>

    @FormUrlEncoded
    @POST("auth/register")
    fun register(@Field("email") email: String, @Field("password") password: String, @Field("name") name: String?): Call<AuthResponse>

    @GET("courses")
    fun getCourses(@Header("Authorization") token: String): Call<CoursesResponse>

    @GET("courses/{id}")
    fun getCourse(@Path("id") id: Int, @Header("Authorization") token: String): Call<Course>

    @GET("users/me")
    fun getUserProfile(@Header("Authorization") token: String): Call<User>
}

object ApiService {
    private const val BASE_URL = "https://84eaa837c159.ngrok-free.app/api/"

    private val retrofit: Retrofit by lazy {
        Retrofit.Builder()
            .baseUrl(BASE_URL)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
    }

    private val api: ApiInterface by lazy {
        retrofit.create(ApiInterface::class.java)
    }

    fun login(email: String, password: String, callback: (AuthResponse?, String?) -> Unit) {
        api.login(email, password).enqueue(object : Callback<AuthResponse> {
            override fun onResponse(call: Call<AuthResponse>, response: Response<AuthResponse>) {
                if (response.isSuccessful) {
                    callback(response.body(), null)
                } else {
                    callback(null, response.errorBody()?.string() ?: "Login failed")
                }
            }

            override fun onFailure(call: Call<AuthResponse>, t: Throwable) {
                callback(null, t.message)
            }
        })
    }

    fun register(email: String, password: String, name: String?, callback: (AuthResponse?, String?) -> Unit) {
        api.register(email, password, name).enqueue(object : Callback<AuthResponse> {
            override fun onResponse(call: Call<AuthResponse>, response: Response<AuthResponse>) {
                if (response.isSuccessful) {
                    callback(response.body(), null)
                } else {
                    callback(null, response.errorBody()?.string() ?: "Registration failed")
                }
            }

            override fun onFailure(call: Call<AuthResponse>, t: Throwable) {
                callback(null, t.message)
            }
        })
    }

    fun getCourses(token: String, callback: (List<Course>?, String?) -> Unit) {
        api.getCourses("Bearer $token").enqueue(object : Callback<CoursesResponse> {
            override fun onResponse(call: Call<CoursesResponse>, response: Response<CoursesResponse>) {
                if (response.isSuccessful) {
                    callback(response.body()?.items, null)
                } else {
                    callback(null, response.errorBody()?.string() ?: "Failed to load courses")
                }
            }

            override fun onFailure(call: Call<CoursesResponse>, t: Throwable) {
                callback(null, t.message)
            }
        })
    }

    fun getCourse(id: Int, token: String, callback: (Course?, String?) -> Unit) {
        api.getCourse(id, "Bearer $token").enqueue(object : Callback<Course> {
            override fun onResponse(call: Call<Course>, response: Response<Course>) {
                if (response.isSuccessful) {
                    callback(response.body(), null)
                } else {
                    callback(null, response.errorBody()?.string() ?: "Failed to load course")
                }
            }

            override fun onFailure(call: Call<Course>, t: Throwable) {
                callback(null, t.message)
            }
        })
    }

    fun getUserProfile(token: String, callback: (User?, String?) -> Unit) {
        api.getUserProfile("Bearer $token").enqueue(object : Callback<User> {
            override fun onResponse(call: Call<User>, response: Response<User>) {
                if (response.isSuccessful) {
                    callback(response.body(), null)
                } else {
                    callback(null, response.errorBody()?.string() ?: "Failed to load profile")
                }
            }

            override fun onFailure(call: Call<User>, t: Throwable) {
                callback(null, t.message)
            }
        })
    }
}