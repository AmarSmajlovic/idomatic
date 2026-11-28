import SwiftUI

struct LoginView: View {
    @State private var email = ""
    @State private var password = ""
    @State private var remember = false

    var body: some View {
        NavigationStack {
            VStack(spacing: 16) {
                Text("Sign in")
                    .font(.largeTitle)
                    .accessibilityIdentifier("text-sign-in")
                TextField("Email", text: $email)
                    .textContentType(.emailAddress)
                    .accessibilityIdentifier("textfield-email")
                SecureField("Password", text: $password)
                    .accessibilityIdentifier("securefield-password")
                Toggle("Remember me", isOn: $remember)
                    .accessibilityIdentifier("toggle-remember-me")
                Button("Log in") {
                    login()
                }
                .buttonStyle(.borderedProminent)
                .accessibilityIdentifier("button-log-in")
                Button {
                    reset()
                } label: {
                    Label("Forgot password", systemImage: "questionmark.circle")
                }
                .accessibilityIdentifier("forgot")
                Image(systemName: "lock.shield")
                    .accessibilityIdentifier("image-lock-shield")
                if remember {
                    Text("We'll keep you signed in")
                        .accessibilityIdentifier("text-we-ll-keep-you-signed-in")
                }
                ForEach(["a", "b"], id: \.self) { item in
                    Text(item)
                        .accessibilityIdentifier("text")
                }
                NavigationLink("Create account", destination: Text("Sign up"))
                    .accessibilityIdentifier("navigationlink-create-account")
            }
            .padding()
        }
    }

    func login() {}
    func reset() {}
}
