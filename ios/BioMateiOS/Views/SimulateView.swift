import SwiftUI

struct SimulateView: View {
    @StateObject private var viewModel = SimulateViewModel()

    var body: some View {
        NavigationStack {
            Form {
                Section("Biology topic") {
                    TextField("e.g. Osmosis, Photosynthesis", text: $viewModel.topic)
                }
                Section("Preferred cultural angle (optional)") {
                    TextField("e.g. Preserving fish with salt", text: $viewModel.culturalContext)
                }
                Section {
                    Button {
                        viewModel.generate()
                    } label: {
                        HStack {
                            if viewModel.isLoading { ProgressView() }
                            Text(viewModel.isLoading ? "Generating..." : "Generate Simulation")
                        }
                    }
                    .disabled(viewModel.isLoading)
                }
                if let error = viewModel.errorMessage {
                    Section { Text(error).foregroundStyle(.red) }
                }
                if let result = viewModel.result {
                    Section("Result") { Text(result) }
                }
            }
            .navigationTitle("Simulate")
        }
    }
}
