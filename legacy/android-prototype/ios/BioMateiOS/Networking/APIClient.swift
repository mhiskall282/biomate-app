import Foundation

enum APIError: Error, LocalizedError {
    case invalidURL
    case requestFailed(String)
    case emptyResponse

    var errorDescription: String? {
        switch self {
        case .invalidURL: return "Invalid backend URL. Check BioMateConfig.swift."
        case .requestFailed(let message): return message
        case .emptyResponse: return "No response was returned. Try again."
        }
    }
}

/// Mirrors the Android app's NetworkModule.kt -- same backend-proxy idea:
/// point this at your deployed backend (backend-example/server.js)
/// rather than embedding a real OpenAI key in a shipped app.
final class APIClient {
    static let shared = APIClient()
    private init() {}

    func generateSimulation(topic: String, culturalContext: String) async throws -> String {
        let systemPrompt = """
        You are a curriculum design assistant for Ghanaian Senior High \
        School Biology teaching. Open with a short, vivid scenario \
        grounded in a Ghanaian cultural context relevant to the topic, \
        pose 2-3 open-ended enquiry questions, then explain the concept \
        clearly. Keep the whole response under 350 words.
        """
        let context = culturalContext.trimmingCharacters(in: .whitespaces).isEmpty
            ? "Use your judgement to pick a fitting Ghanaian cultural context."
            : culturalContext
        let request = OpenAIChatRequest(messages: [
            ChatMessage(role: "system", content: systemPrompt),
            ChatMessage(role: "user", content: "Biology topic: \(topic)\nPreferred cultural angle: \(context)")
        ])
        let response: OpenAIChatResponse = try await postJSON(path: "v1/chat/completions", body: request)
        guard let text = response.choices.first?.message.content, !text.isEmpty else {
            throw APIError.emptyResponse
        }
        return text
    }

    /// NOTE: Khaya isn't proxied through the backend yet (matches the
    /// Android app's current state -- see docs/ARCHITECTURE.md), so this
    /// calls Khaya directly with its own key.
    func translate(text: String, targetLanguageCode: String) async throws -> String {
        guard let url = URL(string: BioMateConfig.khayaBaseURL + "translate") else {
            throw APIError.invalidURL
        }
        var urlRequest = URLRequest(url: url)
        urlRequest.httpMethod = "POST"
        urlRequest.setValue("application/json", forHTTPHeaderField: "Content-Type")
        urlRequest.setValue(BioMateConfig.khayaAPIKey, forHTTPHeaderField: "Ocp-Apim-Subscription-Key")
        urlRequest.httpBody = try JSONEncoder().encode(KhayaTranslateRequest(in: text, lang: "en-\(targetLanguageCode)"))

        let (data, response) = try await URLSession.shared.data(for: urlRequest)
        try Self.checkStatus(response, data: data)
        return String(data: data, encoding: .utf8) ?? ""
    }

    private func postJSON<T: Encodable, R: Decodable>(path: String, body: T) async throws -> R {
        guard let url = URL(string: BioMateConfig.backendBaseURL + path) else {
            throw APIError.invalidURL
        }
        var urlRequest = URLRequest(url: url)
        urlRequest.httpMethod = "POST"
        urlRequest.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if !BioMateConfig.useBackendProxy {
            urlRequest.setValue("Bearer \(BioMateConfig.openAIAPIKey)", forHTTPHeaderField: "Authorization")
        }
        urlRequest.httpBody = try JSONEncoder().encode(body)

        let (data, response) = try await URLSession.shared.data(for: urlRequest)
        try Self.checkStatus(response, data: data)
        return try JSONDecoder().decode(R.self, from: data)
    }

    private static func checkStatus(_ response: URLResponse, data: Data) throws {
        guard let httpResponse = response as? HTTPURLResponse, (200...299).contains(httpResponse.statusCode) else {
            throw APIError.requestFailed(String(data: data, encoding: .utf8) ?? "Unknown error")
        }
    }
}
