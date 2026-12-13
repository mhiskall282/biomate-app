import Foundation

// Mirrors the Android app's data/remote/Models.kt shapes for the two
// endpoints this scaffold uses (chat completions text generation and
// Khaya translation). Not the full set -- quiz generation's JSON schema,
// vision/identify, and image generation aren't ported in this scaffold.
// See ios/README.md for the full list of what's here vs. not.

struct ChatMessage: Codable {
    let role: String
    let content: String
}

struct OpenAIChatRequest: Codable {
    var model: String = "gpt-4o-mini"
    let messages: [ChatMessage]
    var temperature: Double = 0.8
}

struct OpenAIChoice: Codable {
    let index: Int?
    let message: ChatMessage
    let finish_reason: String?
}

struct OpenAIChatResponse: Codable {
    let id: String?
    let choices: [OpenAIChoice]
}

struct KhayaTranslateRequest: Codable {
    let `in`: String
    let lang: String
}

struct SupportedLanguage: Identifiable, Hashable {
    let id = UUID()
    let code: String
    let label: String
}

let supportedLanguages: [SupportedLanguage] = [
    SupportedLanguage(code: "tw", label: "Twi"),
    SupportedLanguage(code: "ee", label: "Ewe"),
    SupportedLanguage(code: "ga", label: "Ga"),
    SupportedLanguage(code: "dag", label: "Dagbani"),
    SupportedLanguage(code: "gaa", label: "Frafra")
]
