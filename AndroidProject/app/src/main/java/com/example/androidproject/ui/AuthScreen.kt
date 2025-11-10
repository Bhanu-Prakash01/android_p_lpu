package com.example.androidproject.ui

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavController
import com.example.androidproject.R
import com.example.androidproject.viewmodel.AuthViewModel
import com.example.androidproject.viewmodel.AuthState

@Composable
fun AuthScreen(
    navController: NavController,
    onAuthSuccess: (String) -> Unit,
    isRegister: Boolean,
    viewModel: AuthViewModel = viewModel()
) {
    val authState by viewModel.authState.collectAsState()

    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var name by remember { mutableStateOf("") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(
            text = if (isRegister) stringResource(R.string.register) else stringResource(R.string.login),
            style = MaterialTheme.typography.headlineLarge,
            color = MaterialTheme.colorScheme.primary
        )

        Spacer(modifier = Modifier.height(32.dp))

        OutlinedTextField(
            value = email,
            onValueChange = { email = it },
            label = { Text(stringResource(R.string.email)) },
            modifier = Modifier.fillMaxWidth(),
            shape = MaterialTheme.shapes.medium
        )

        Spacer(modifier = Modifier.height(16.dp))

        OutlinedTextField(
            value = password,
            onValueChange = { password = it },
            label = { Text(stringResource(R.string.password)) },
            visualTransformation = PasswordVisualTransformation(),
            modifier = Modifier.fillMaxWidth(),
            shape = MaterialTheme.shapes.medium
        )

        if (isRegister) {
            Spacer(modifier = Modifier.height(16.dp))
            OutlinedTextField(
                value = name,
                onValueChange = { name = it },
                label = { Text(stringResource(R.string.name)) },
                modifier = Modifier.fillMaxWidth(),
                shape = MaterialTheme.shapes.medium
            )
        }

        Spacer(modifier = Modifier.height(24.dp))

        Button(
            onClick = {
                if (isRegister) {
                    viewModel.register(email, password, name.ifEmpty { null })
                } else {
                    viewModel.login(email, password)
                }
            },
            modifier = Modifier.fillMaxWidth().height(56.dp),
            enabled = authState !is AuthState.Loading,
            shape = MaterialTheme.shapes.medium
        ) {
            Text(
                if (isRegister) stringResource(R.string.register) else stringResource(R.string.login),
                style = MaterialTheme.typography.labelLarge
            )
        }

        Spacer(modifier = Modifier.height(16.dp))

        TextButton(
            onClick = {
                viewModel.resetState()
                navController.navigate(if (isRegister) "login" else "register")
            }
        ) {
            Text(
                if (isRegister) "Already have an account? ${stringResource(R.string.login)}" else "Don't have an account? ${stringResource(R.string.register)}",
                style = MaterialTheme.typography.bodyMedium
            )
        }

        when (authState) {
            is AuthState.Loading -> CircularProgressIndicator()
            is AuthState.Success -> {
                val response = (authState as AuthState.Success).authResponse
                LaunchedEffect(Unit) {
                    onAuthSuccess(response.token)
                }
            }
            is AuthState.Error -> {
                val error = (authState as AuthState.Error).message
                Text(text = "Error: $error", color = MaterialTheme.colorScheme.error)
            }
            else -> {}
        }
    }
}