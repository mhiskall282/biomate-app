import Foundation

@MainActor
final class SimulateViewModel: ObservableObject {
    @Published var topic = ""
    @Published var culturalContext = ""
    @Published var isLoading = false
    @Published var result: String?
    @Published var errorMessage: String?

    func generate() {
        guard !topic.trimmingCharacters(in: .whitespaces).isEmpty else {
            errorMessage = "Enter a biology topic first."
            return
        }
        isLoading = true
        errorMessage = nil
        result = nil
        Task {
            do {
                result = try await APIClient.shared.generateSimulation(topic: topic, culturalContext: culturalContext)
            } catch {
                errorMessage = error.localizedDescription
            }
            isLoading = false
        }
    }
}
