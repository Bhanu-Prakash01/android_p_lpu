package com.example.androidproject.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavController
import com.example.androidproject.R
import com.example.androidproject.data.Course
import com.example.androidproject.viewmodel.CourseViewModel
import com.example.androidproject.viewmodel.CourseState

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CourseListScreen(
    navController: NavController,
    token: String,
    onCourseClick: (Int) -> Unit,
    onProfileClick: () -> Unit,
    onLogout: () -> Unit,
    viewModel: CourseViewModel = viewModel()
) {
    val courseState by viewModel.courseState.collectAsState()

    LaunchedEffect(Unit) {
        viewModel.loadCourses(token)
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        stringResource(R.string.courses),
                        style = MaterialTheme.typography.titleLarge
                    )
                },
                actions = {
                    TextButton(onClick = onProfileClick) {
                        Text(
                            stringResource(R.string.profile),
                            style = MaterialTheme.typography.labelLarge
                        )
                    }
                    TextButton(onClick = onLogout) {
                        Text(
                            stringResource(R.string.logout),
                            style = MaterialTheme.typography.labelLarge
                        )
                    }
                }
            )
        }
    ) { padding ->
        when (courseState) {
            is CourseState.Loading -> {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator()
                }
            }
            is CourseState.CoursesLoaded -> {
                val courses = (courseState as CourseState.CoursesLoaded).courses
                LazyColumn(modifier = Modifier.padding(padding)) {
                    items(courses) { course ->
                        CourseItem(course, onCourseClick)
                    }
                }
            }
            is CourseState.Error -> {
                val error = (courseState as CourseState.Error).message
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Text(text = "Error: $error", color = MaterialTheme.colorScheme.error)
                }
            }
            else -> {}
        }
    }
}

@Composable
fun CourseItem(course: Course, onClick: (Int) -> Unit) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .padding(12.dp)
            .clickable { onClick(course.id) },
        elevation = CardDefaults.cardElevation(defaultElevation = 6.dp),
        shape = MaterialTheme.shapes.large
    ) {
        Column(modifier = Modifier.padding(20.dp)) {
            Text(
                text = course.title,
                style = MaterialTheme.typography.headlineSmall,
                color = MaterialTheme.colorScheme.primary
            )
            Spacer(modifier = Modifier.height(8.dp))
            course.description?.let {
                Text(
                    text = it,
                    style = MaterialTheme.typography.bodyLarge,
                    color = MaterialTheme.colorScheme.onSurface
                )
            }
            Spacer(modifier = Modifier.height(12.dp))
            Row(modifier = Modifier.fillMaxWidth()) {
                course.instructor?.let {
                    Text(
                        text = "${stringResource(R.string.instructor)}: $it",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.secondary,
                        modifier = Modifier.weight(1f)
                    )
                }
                course.category?.let {
                    Text(
                        text = "${stringResource(R.string.category)}: $it",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.tertiary,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    }
}