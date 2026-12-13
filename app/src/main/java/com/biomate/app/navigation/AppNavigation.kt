package com.biomate.app.navigation

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Chat
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Science
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.navArgument
import com.biomate.app.ui.screens.*
import com.biomate.app.viewmodel.AccessibilityViewModel
import com.biomate.app.viewmodel.AppModeViewModel

private object Routes {
    const val HOME = "home"; const val TOPICS = "topics"; const val AI = "ai?topic={topic}"; const val LAB = "lab"; const val PROFILE = "profile"; const val SETTINGS = "settings"; const val CLASSROOM = "classroom"; const val TOPIC = "topic/{topicId}"; const val TRANSPORT = "transport"; const val FOODWEB = "foodweb"; const val GENETICS = "genetics"; const val ENZYME = "enzyme"; const val PHOTOSYNTHESIS = "photosynthesis"; const val MITOSIS = "mitosis"; const val MEIOSIS = "meiosis"; const val IDENTIFY = "identify"; const val TRANSLATE = "translate"; const val WORKSPACE = "workspace"
}

@Composable
fun AppNavigation(accessibility: AccessibilityViewModel, appMode: AppModeViewModel) {
    if (!appMode.authenticated) { AuthScreen(appMode); return }
    val nav = rememberNavController()
    val bottom = listOf(Routes.HOME, Routes.TOPICS, Routes.LAB, Routes.AI, Routes.PROFILE)
    Scaffold(bottomBar = {
        NavigationBar { val entry by nav.currentBackStackEntryAsState(); val route = entry?.destination?.route
            bottom.forEach { r ->
                val (label, icon) = when(r) { Routes.HOME -> "Home" to Icons.Filled.Home; Routes.TOPICS -> "Topics" to Icons.Filled.MenuBook; Routes.LAB -> "Lab" to Icons.Filled.Science; Routes.AI -> "AI" to Icons.Filled.Chat; else -> "Profile" to Icons.Filled.Person }
                NavigationBarItem(selected = route == r, onClick = { nav.navigate(r.replace("?topic={topic}", "?topic=")) { popUpTo(nav.graph.findStartDestination().id){saveState=true}; launchSingleTop=true; restoreState=true } }, icon={Icon(icon,label)}, label={Text(label)})
            }
        }
    }) { padding ->
        NavHost(navController = nav, startDestination = Routes.HOME) {
            composable(Routes.HOME) { HomeScreen(modifier=Modifier.padding(padding), appMode=appMode, onNavigateToSimulate={topic->nav.navigate("ai?topic=${android.net.Uri.encode(topic)}")}, onNavigateToTranslate={nav.navigate(Routes.TRANSLATE)}, onNavigateToSimulations={nav.navigate(Routes.LAB)}, onNavigateToIdentify={nav.navigate(Routes.IDENTIFY)}, onNavigateToClassroom={nav.navigate(Routes.CLASSROOM)}, onOpenLesson={}) }
            composable(Routes.TOPICS) { TopicsScreen(onOpenTopic={nav.navigate("topic/${android.net.Uri.encode(it)}")}, modifier=Modifier.padding(padding)) }
            composable(Routes.TOPIC, arguments=listOf(navArgument("topicId"){type=NavType.StringType})) { e -> TopicDetailScreen(e.arguments?.getString("topicId").orEmpty(), onOpenSimulation={ id -> when(id){"cell-transport"->nav.navigate(Routes.TRANSPORT);"photosynthesis"->nav.navigate(Routes.PHOTOSYNTHESIS);"dna","dna-replication"->nav.navigate(Routes.GENETICS);else->nav.navigate(Routes.LAB)}}, modifier=Modifier.padding(padding)) }
            composable(Routes.AI, arguments=listOf(navArgument("topic"){type=NavType.StringType;defaultValue=""})) { e -> TutorScreen(initialTopic=e.arguments?.getString("topic").orEmpty(), modifier=Modifier.padding(padding)) }
            composable(Routes.LAB) { SimulationsScreen(modifier=Modifier.padding(padding), onOpenSimulation={ route -> nav.navigate(route) }, onOpenTrials={}) }
            composable(Routes.PROFILE) { SettingsScreen(modifier=Modifier.padding(padding), accessibility=accessibility, appMode=appMode) }
            composable(Routes.SETTINGS) { SettingsScreen(modifier=Modifier.padding(padding), accessibility=accessibility, appMode=appMode) }
            composable(Routes.CLASSROOM) { if (appMode.isTeacherMode) ClassroomScreen(modifier=Modifier.padding(padding)) else LearnerClassroomScreen(modifier=Modifier.padding(padding)) }
            composable(Routes.TRANSPORT) { TransportSimScreen(Modifier.padding(padding)) }
            composable(Routes.FOODWEB) { FoodWebSimScreen(Modifier.padding(padding)) }
            composable(Routes.GENETICS) { GeneticsSimScreen(Modifier.padding(padding)) }
            composable(Routes.ENZYME) { EnzymeSimScreen(Modifier.padding(padding)) }
            composable(Routes.PHOTOSYNTHESIS) { PhotosynthesisHtmlSimScreen(Modifier.padding(padding)) }
            composable(Routes.MITOSIS) { MitosisHtmlSimScreen(Modifier.padding(padding)) }
            composable(Routes.MEIOSIS) { MeiosisSimScreen(Modifier.padding(padding)) }
            composable(Routes.IDENTIFY) { IdentifyScreen(Modifier.padding(padding)) }
            composable(Routes.TRANSLATE) { TranslationScreen(Modifier.padding(padding), accessibility) }
            composable(Routes.WORKSPACE) { WorkspaceScreen(Modifier.padding(padding), onOpenLesson={}) }
        }
    }
}
