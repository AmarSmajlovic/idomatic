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
        Text("Sign in", modifier = Modifier.testTag("text-sign-in"))
        Text("Hi $name, dobro došli", modifier = Modifier.testTag("text-hi-dobro-dosli"))
        TextField(
            value = email,
            onValueChange = { email = it },
            label = { Text("Email") },
            modifier = Modifier.testTag("textfield-email"),
        )
        OutlinedTextField(value = password, onValueChange = { password = it }, modifier = Modifier.testTag("outlinedtextfield-password"))
        Row {
            Checkbox(checked = remember, onCheckedChange = { remember = it }, modifier = Modifier.testTag("checkbox-remember"))
            Text("Remember me", modifier = Modifier.testTag("text-remember-me"))
        }
        Button(
            onClick = onLogin,
            modifier = Modifier.fillMaxWidth().padding(top = 8.dp).testTag("button-log-in")
        ) {
            Text("Log in")
        }
        TextButton(onClick = {}, modifier = Modifier.testTag("textbutton-forgot-password")) { Text("Forgot password") }
        IconButton(onClick = {}, modifier = Modifier.testTag("iconbutton-delete-account")) {
            Icon(Icons.Filled.Delete, contentDescription = "Delete account")
        }
        Text("Footer", Modifier.padding(4.dp).testTag("text-footer"))
        Button(onClick = {}, modifier = Modifier.testTag("submit")) { Text("Submit") }
        LazyColumn {
            items(items) { item -> Text(item, modifier = Modifier.testTag("text")) }
        }
    }
}

fun notComposable(): String = "Text(\"x\")"

@Preview
@Composable
fun LoginScreenPreview() {
    Text("Preview only")
}
