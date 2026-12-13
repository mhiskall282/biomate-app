import Foundation

@MainActor
final class TranslateViewModel: ObservableObject {
    @Published var sourceText = ""
    @Published var selectedLanguage = supportedLanguages[0]
    @Published var isLoading = false
    @Published var translated: String?
    @Published var errorMessage: String?

    func translate() {
        guard !sourceText.trimmingCharacters(in: .whitespaces).isEmpty else {
            errorMessage = "Enter some text to translate first."
            return
        }
        isLoading = true
        errorMessage = nil
        translated = nil
        Task {
            do {
                translated = try await APIClient.shared.translate(text: sourceText, targetLanguageCode: selectedLanguage.code)
            } catch {
                errorMessage = error.localizedDescription
            }
            isLoading = false
        }
    }
}
