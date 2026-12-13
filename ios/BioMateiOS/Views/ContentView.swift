import SwiftUI

struct ContentView: View {
    var body: some View {
        TabView {
            HomeView()
                .tabItem { Label("Home", systemImage: "house.fill") }
            SimulateView()
                .tabItem { Label("Simulate", systemImage: "bubble.left.and.bubble.right.fill") }
            TranslateView()
                .tabItem { Label("Translate", systemImage: "globe") }
        }
    }
}
