package com.example.app

import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.runComposeUiTest
import kotlin.test.Test
import kotlin.test.assertTrue

@OptIn(ExperimentalTestApi::class)
class TagsTest {
    @Test
    fun everyTagFindsANode() = runComposeUiTest {
        var loggedIn = false
        setContent { LoginScreen("Amra", listOf("a", "b")) { loggedIn = true } }

        for (tag in listOf(
            "text-sign-in", "text-hi-dobro-dosli", "textfield-email",
            "outlinedtextfield-password", "checkbox-remember", "text-remember-me",
            "button-log-in", "textbutton-forgot-password", "iconbutton-delete-account",
            "text-footer", "submit",
        )) {
            onNodeWithTag(tag).assertExists()
        }

        onNodeWithTag("textfield-email").performTextInput("a@b.co")
        onNodeWithTag("button-log-in").performClick()
        assertTrue(loggedIn)
    }
}
