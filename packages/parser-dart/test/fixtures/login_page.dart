import 'package:flutter/material.dart';

class LoginPage extends StatefulWidget {
  const LoginPage({super.key});

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final _emailController = TextEditingController();
  bool _remember = false;
  String name = 'Amra';
  final items = ['Inbox', 'Sent'];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Sign in')),
      body: Column(
        children: [
          Text('Hi $name, dobro došli'),
          TextField(
            controller: _emailController,
            decoration: const InputDecoration(labelText: 'Email'),
          ),
          TextField(controller: _emailController),
          SwitchListTile(
            title: const Text('Remember me'),
            value: _remember,
            onChanged: (v) => setState(() => _remember = v),
          ),
          ElevatedButton(
            onPressed: _login,
            child: const Text('Log in'),
          ),
          TextButton(onPressed: () {}, child: const Text('Forgot password')),
          IconButton(onPressed: () {}, icon: const Icon(Icons.delete_outline)),
          IconButton(
            tooltip: 'Settings',
            onPressed: () {},
            icon: const Icon(Icons.settings),
          ),
          const Row(children: [Icon(Icons.lock), Text('Secure')]),
          ElevatedButton(
            key: const Key('submit'),
            onPressed: _login,
            child: const Text('Submit'),
          ),
          for (final item in items) Text(item),
          ...items.map((item) => ListTile(title: Text(item))),
          SizedBox(
            height: 100,
            child: ListView.builder(
              itemCount: items.length,
              itemBuilder: (context, i) => ListTile(title: Text(items[i])),
            ),
          ),
          Builder(builder: (context) => const Text('Inside builder')),
          _row('A'),
          _row('B'),
          Image.asset('assets/images/logo.png', width: 10, errorBuilder: (c, e, s) => const SizedBox()),
        ],
      ),
    );
  }

  Widget _row(String label) {
    return ListTile(title: Text(label));
  }

  void _login() {}
}
