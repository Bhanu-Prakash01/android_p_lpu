package com.example.androidproject

import android.content.Context
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.example.androidproject.ui.theme.AndroidProjectTheme
import com.example.androidproject.ui.AuthScreen
import com.example.androidproject.ui.CourseListScreen
import com.example.androidproject.ui.CourseDetailScreen
import com.example.androidproject.ui.ProfileScreen

class MainActivity : ComponentActivity() {
    private var authToken by mutableStateOf<String?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        // Load token from SharedPreferences
        val prefs = getSharedPreferences("app_prefs", Context.MODE_PRIVATE)
        authToken = prefs.getString("token", null)

        setContent {
            AndroidProjectTheme {
                val navController = rememberNavController()
                NavHost(
                    navController = navController,
                    startDestination = if (authToken != null) "home" else "login"
                ) {
                    composable("login") {
                        AuthScreen(
                            navController = navController,
                            onAuthSuccess = { token ->
                                authToken = token
                                prefs.edit().putString("token", token).apply()
                                navController.navigate("home") {
                                    popUpTo("login") { inclusive = true }
                                }
                            },
                            isRegister = false
                        )
                    }
                    composable("register") {
                        AuthScreen(
                            navController = navController,
                            onAuthSuccess = { token ->
                                authToken = token
                                prefs.edit().putString("token", token).apply()
                                navController.navigate("home") {
                                    popUpTo("register") { inclusive = true }
                                }
                            },
                            isRegister = true
                        )
                    }
                    composable("home") {
                        CourseListScreen(
                            navController = navController,
                            token = authToken!!,
                            onCourseClick = { courseId ->
                                navController.navigate("course/$courseId")
                            },
                            onProfileClick = {
                                navController.navigate("profile")
                            },
                            onLogout = {
                                authToken = null
                                prefs.edit().remove("token").apply()
                                navController.navigate("login") {
                                    popUpTo("home") { inclusive = true }
                                }
                            }
                        )
                    }
                    composable("course/{courseId}") { backStackEntry ->
                        val courseId = backStackEntry.arguments?.getString("courseId")?.toIntOrNull()
                        if (courseId != null) {
                            CourseDetailScreen(
                                navController = navController,
                                courseId = courseId,
                                token = authToken!!,
                                onBack = { navController.popBackStack() }
                            )
                        }
                    }
                    composable("profile") {
                        ProfileScreen(
                            navController = navController,
                            token = authToken!!,
                            onBack = { navController.popBackStack() }
                        )
                    }
                }
            }
        }
    }
}