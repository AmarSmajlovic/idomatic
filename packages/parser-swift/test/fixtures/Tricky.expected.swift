import SwiftUI

enum Route: Hashable { case profile }
enum Tab { case home, settings }

struct ItemRow: View {
    let name: String
    var body: some View { Text(name).accessibilityIdentifier("text") }
}

struct SettingsView: View {
    @State private var name = "Amra"
    @State private var wifi = true
    @State private var volume = 0.5
    @State private var tab = Tab.home
    @State private var city = ""
    @State private var showAlert = false

    var body: some View {
        NavigationStack {
            Form {
                Section("Profile") {
                    Text("Hi \(name)")
                        .accessibilityIdentifier("text-hi")
                    Text("Prijavi se — ćao")
                        .accessibilityIdentifier("text-prijavi-se-cao")
                    TextField("", text: $city)
                        .accessibilityIdentifier("textfield-city")
                    Toggle(isOn: $wifi) {
                        Text("Wi-Fi")
                    }
                        .accessibilityIdentifier("toggle-wi-fi")
                    Slider(value: $volume)
                        .accessibilityIdentifier("slider-volume")
                    Picker("Tab", selection: $tab) {
                        Text("Home").tag(Tab.home)
                        Text("Settings").tag(Tab.settings)
                    }
                        .accessibilityIdentifier("picker-tab")
                    Button(action: save) {
                        Text("Save")
                    }
                        .accessibilityIdentifier("button-save")
                    Button("Log in") { save() }
                        .accessibilityIdentifier("button-log-in")
                    Button("Log in") { save() }
                        .accessibilityIdentifier("button-log-in-2")
                    Button("Delete", role: .destructive) { showAlert = true }
                        .accessibilityLabel("Delete account")
                        .accessibilityIdentifier("button-delete-account")
                    Text("Bold").bold().italic()
                        .accessibilityIdentifier("text-bold")
                    Text("A") + Text("B")
                    ItemRow(name: "custom view")
                }
                Section {
                    Menu {
                        Button("Rename") { save() }
                            .accessibilityIdentifier("button-rename")
                        Button("Duplicate") { save() }
                            .accessibilityIdentifier("button-duplicate")
                    } label: {
                        Label("Actions", systemImage: "ellipsis.circle")
                    }
                        .accessibilityIdentifier("menu-actions")
                    NavigationLink {
                        Text("Detail screen")
                            .accessibilityIdentifier("text-detail-screen")
                    } label: {
                        Text("Open detail")
                    }
                        .accessibilityIdentifier("navigationlink-open-detail")
                    NavigationLink(value: Route.profile) {
                        Label("Profile", systemImage: "person")
                    }
                        .accessibilityIdentifier("navigationlink-profile")
                    switch tab {
                    case .home:
                        Image(systemName: "house")
                            .accessibilityIdentifier("image-house")
                    case .settings:
                        Image("settings-art")
                            .accessibilityIdentifier("image-settings-art")
                    }
                    header()
                }
            }
            .navigationTitle(Text("Settings"))
            .alert("Sure?", isPresented: $showAlert) {
                Button("Cancel", role: .cancel) {}
                    .accessibilityIdentifier("button-cancel")
            }
        }
    }

    @ViewBuilder
    func header() -> some View {
        Text("Header")
            .accessibilityIdentifier("text-header")
    }

    func caption() -> Text {
        Text("Caption")
    }

    var footer: Text {
        Text("Footer")
    }

    func save() {}
}

struct SettingsView_Previews: PreviewProvider {
    static var previews: some View {
        Text("Old preview")
    }
}

#Preview("Settings") {
    SettingsView()
}
