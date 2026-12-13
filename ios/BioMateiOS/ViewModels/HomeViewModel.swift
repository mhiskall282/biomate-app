import Foundation

@MainActor
final class HomeViewModel: ObservableObject {
    @Published var welcomeText = "A culturally responsive, AI-assisted companion for Year 1-2 Biology."
}
