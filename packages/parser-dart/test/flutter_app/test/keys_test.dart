import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:verify_app/login_page.dart';

void main() {
  testWidgets('idomatic keys find the widgets', (tester) async {
    tester.view.physicalSize = const Size(1200, 4000);
    addTearDown(tester.view.reset);
    await tester.pumpWidget(const MaterialApp(home: LoginPage()));

    for (final key in [
      'text-sign-in', 'text-hi-dobro-dosli', 'textfield-email', 'textfield-email-2',
      'switchlisttile-remember-me', 'elevatedbutton-log-in', 'textbutton-forgot-password',
      'iconbutton-delete-outline', 'iconbutton-settings', 'icon-lock', 'text-secure',
      'text-inside-builder', 'image-logo', 'submit',
    ]) {
      expect(find.byKey(Key(key)), findsOneWidget, reason: key);
    }

    await tester.enterText(find.byKey(const Key('textfield-email')), 'a@b.co');
    await tester.tap(find.byKey(const Key('switchlisttile-remember-me')));
    await tester.tap(find.byKey(const Key('elevatedbutton-log-in')));
    await tester.pump();
    expect(find.text('a@b.co'), findsNWidgets(2)); // both fields share a controller
  });
}
