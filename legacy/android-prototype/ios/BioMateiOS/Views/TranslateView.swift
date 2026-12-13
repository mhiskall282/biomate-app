import SwiftUI

struct TranslateView: View {
    @StateObject private var viewModel = TranslateViewModel()

    var body: some View {
        NavigationStack {
            Form {
                Section("Text to translate (English)") {
                    TextField("Enter text", text: $viewModel.sourceText, axis: .vertical)
                }
                Section("Target language") {
                    Picker("Language", selection: $viewModel.selectedLanguage) {
                        ForEach(supportedLanguages) { language in
                            Text(language.label).tag(language)
                        }
                    }
                }
                Section {
                    Button {
                        viewModel.translate()
                    } label: {
                        HStack {
                            if viewModel.isLoading { ProgressView() }
                            Text(viewModel.isLoading ? "Translating..." : "Translate")
                        }
                    }
                    .disabled(viewModel.isLoading)
                }
                if let error = viewModel.errorMessage {
                    Section { Text(error).foregroundStyle(.red) }
                }
                if let translated = viewModel.translated {
                    Section("Result") { Text(translated) }
                }
            }
            .navigationTitle("Translate")
        }
    }
}
