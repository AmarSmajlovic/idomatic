package com.example.app

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp

@Composable
fun LoginScreen(name: String, items: List<String>, onLogin: () -> Unit) {
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var remember by remember { mutableStateOf(false) }

    Column {
        Text("Sign in")
        Text("Hi $name, dobro došli")
        TextField(
            value = email,
            onValueChange = { email = it },
            label = { Text("Email") },
        )
        OutlinedTextField(value = password, onValueChange = { password = it })
        Row {
            Checkbox(checked = remember, onCheckedChange = { remember = it })
            Text("Remember me")
        }
        Button(
            onClick = onLogin,
            modifier = Modifier.fillMaxWidth().padding(top = 8.dp)
        ) {
            Text("Log in")
        }
        TextButton(onClick = {}) { Text("Forgot password") }
        IconButton(onClick = {}) {
            Icon(Icons.Filled.Delete, contentDescription = "Delete account")
        }
        Text("Footer", Modifier.padding(4.dp))
        Button(onClick = {}, modifier = Modifier.testTag("submit")) { Text("Submit") }
        LazyColumn {
            items(items) { item -> Text(item) }
        }
    }
}

fun notComposable(): String = "Text(\"x\")"

@Preview
@Composable
fun LoginScreenPreview() {
    Text("Preview only")
}
