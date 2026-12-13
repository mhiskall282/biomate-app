import Foundation

/// Mirrors local.properties on Android -- fill these in before building.
///
/// SECURITY NOTE: this simple version keeps the scaffold easy to read at
/// the cost of an extra layer real production code should have. Don't
/// commit real keys into a file like this in a shared repo -- a proper
/// setup reads these from an .xcconfig file kept out of git (the same
/// role local.properties plays on Android), or better yet just sets
/// useBackendProxy = true so no real key ever needs to live on-device.
enum BioMateConfig {
    static let useBackendProxy = false
    static let backendBaseURL = "https://your-deployed-backend.example.com/"
    static let openAIAPIKey = "sk-REPLACE_ME"
    static let khayaBaseURL = "https://translation-api.ghananlp.org/"
    static let khayaAPIKey = "REPLACE_ME"
}
