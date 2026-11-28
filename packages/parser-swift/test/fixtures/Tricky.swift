import SwiftUI

enum Route: Hashable { case profile }
enum Tab { case home, settings }

struct ItemRow: View {
    let name: String
    var body: some View { Text(name) }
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
                    Text("Prijavi se — ćao")
                    TextField("", text: $city)
                    Toggle(isOn: $wifi) {
                        Text("Wi-Fi")
                    }
                    Slider(value: $volume)
                    Picker("Tab", selection: $tab) {
                        Text("Home").tag(Tab.home)
                        Text("Settings").tag(Tab.settings)
                    }
                    Button(action: save) {
                        Text("Save")
                    }
                    Button("Log in") { save() }
                        .accessibilityIdentifier("button-log-in")
                    Button("Log in") { save() }
                    Button("Delete", role: .destructive) { showAlert = true }
                        .accessibilityLabel("Delete account")
                    Text("Bold").bold().italic()
                    Text("A") + Text("B")
                    ItemRow(name: "custom view")
                }
                Section {
                    Menu {
                        Button("Rename") { save() }
                        Button("Duplicate") { save() }
                    } label: {
                        Label("Actions", systemImage: "ellipsis.circle")
                    }
                    NavigationLink {
                        Text("Detail screen")
                    } label: {
                        Text("Open detail")
                    }
                    NavigationLink(value: Route.profile) {
                        Label("Profile", systemImage: "person")
                    }
                    switch tab {
                    case .home:
                        Image(systemName: "house")
                    case .settings:
                        Image("settings-art")
                    }
                    header()
                }
            }
            .navigationTitle(Text("Settings"))
            .alert("Sure?", isPresented: $showAlert) {
                Button("Cancel", role: .cancel) {}
            }
        }
    }

    @ViewBuilder
    func header() -> some View {
        Text("Header")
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
