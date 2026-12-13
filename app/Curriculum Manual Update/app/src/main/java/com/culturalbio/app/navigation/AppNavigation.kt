package com.culturalbio.app.navigation

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Accessibility
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.Translate
import androidx.compose.material.icons.filled.TrendingUp
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.culturalbio.app.ui.screens.AccessibilityScreen
import com.culturalbio.app.ui.screens.HomeScreen
import com.culturalbio.app.ui.screens.ProgressScreen
import com.culturalbio.app.ui.screens.TopicDetailScreen
import com.culturalbio.app.ui.screens.TopicsScreen
import com.culturalbio.app.ui.screens.TranslationScreen
import com.culturalbio.app.viewmodel.AccessibilityViewModel

sealed class Destination(val route: String, val label: String) {
    data object Home : Destination("home", "Home")
    data object Topics : Destination("topics", "Topics")
    data object Progress : Destination("progress", "Progress")
    data object Translate : Destination("translate", "Translate")
    data object Accessibility : Destination("accessibility", "Access")
    data object TopicDetail : Destination("topic/{topicId}", "Topic") {
        fun create(topicId: String) = "topic/$topicId"
    }
}

private val bottomNavItems = listOf(
    Destination.Home,
    Destination.Topics,
    Destination.Progress,
    Destination.Translate,
    Destination.Accessibility
)

@Composable
fun AppNavigation(accessibility: AccessibilityViewModel) {
    val navController = rememberNavController()
    Scaffold(
        bottomBar = {
            NavigationBar {
                val entry by navController.currentBackStackEntryAsState()
                val current = entry?.destination
                bottomNavItems.forEach { destination ->
                    NavigationBarItem(
                        selected = current?.hierarchy?.any { it.route == destination.route } == true,
                        onClick = {
                            navController.navigate(destination.route) {
                                popUpTo(navController.graph.findStartDestination().id) { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        icon = {
                            val icon = when (destination) {
                                Destination.Home -> Icons.Filled.Home
                                Destination.Topics -> Icons.Filled.MenuBook
                                Destination.Progress -> Icons.Filled.TrendingUp
                                Destination.Translate -> Icons.Filled.Translate
                                Destination.Accessibility -> Icons.Filled.Accessibility
                                else -> Icons.Filled.Home
                            }
                            Icon(icon, contentDescription = destination.label)
                        },
                        label = { Text(destination.label) }
                    )
                }
            }
        }
    ) { innerPadding ->
        NavHost(navController, startDestination = Destination.Home.route, modifier = Modifier) {
            composable(Destination.Home.route) { HomeScreen(Modifier.padding(innerPadding)) }
            composable(Destination.Topics.route) {
                TopicsScreen(Modifier.padding(innerPadding), onTopicSelected = { navController.navigate(Destination.TopicDetail.create(it)) })
            }
            composable(Destination.Progress.route) { ProgressScreen(Modifier.padding(innerPadding)) }
            composable(Destination.Translate.route) { TranslationScreen(Modifier.padding(innerPadding), accessibility) }
            composable(Destination.Accessibility.route) { AccessibilityScreen(Modifier.padding(innerPadding), accessibility) }
            composable(Destination.TopicDetail.route) { backStack ->
                val id = backStack.arguments?.getString("topicId") ?: return@composable
                TopicDetailScreen(id, onBack = { navController.popBackStack() })
            }
        }
    }
}
