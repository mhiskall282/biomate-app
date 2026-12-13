import SwiftUI

struct HomeView: View {
    @StateObject private var viewModel = HomeViewModel()

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Text("BioMate")
                        .font(.largeTitle.bold())
                    Text(viewModel.welcomeText)
                        .font(.body)
                        .foregroundStyle(.secondary)

                    GroupBox("AI Simulation Generator") {
                        Text("Enter a biology topic in the Simulate tab and get a culturally grounded lesson.")
                            .font(.subheadline)
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }

                    GroupBox("Local Language Translation") {
                        Text("Translate text into Twi, Ewe, Ga, Dagbani, or Frafra in the Translate tab.")
                            .font(.subheadline)
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }

                    GroupBox("Not yet in this iOS scaffold") {
                        Text("Adaptive learning, gamification, the four interactive simulations, photo identification, Workspace, and Classrooms exist in the Android app but aren't ported here yet. See ios/README.md.")
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }
                }
                .padding()
            }
            .navigationTitle("Home")
        }
    }
}
