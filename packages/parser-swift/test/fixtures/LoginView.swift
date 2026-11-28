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
                TextField("Email", text: $email)
                    .textContentType(.emailAddress)
                SecureField("Password", text: $password)
                Toggle("Remember me", isOn: $remember)
                Button("Log in") {
                    login()
                }
                .buttonStyle(.borderedProminent)
                Button {
                    reset()
                } label: {
                    Label("Forgot password", systemImage: "questionmark.circle")
                }
                .accessibilityIdentifier("forgot")
                Image(systemName: "lock.shield")
                if remember {
                    Text("We'll keep you signed in")
                }
                ForEach(["a", "b"], id: \.self) { item in
                    Text(item)
                }
                NavigationLink("Create account", destination: Text("Sign up"))
            }
            .padding()
        }
    }

    func login() {}
    func reset() {}
}
