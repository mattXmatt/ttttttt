# MobilApp Contribution Guide

## Prerequisites

- Flutter SDK 3.5.3+
- Dart SDK (bundled with Flutter)
- Android Studio with Android SDK and NDK 27.0.12077973
- Xcode with CocoaPods (macOS only, for iOS development)
- Git

## Setup

```bash
git clone <repository-url>
cd Area/app/MobilApp/area_mobile
flutter pub get
```

### Configure Backend URL

Update hardcoded backend URLs in source files:
- `lib/AuthService/authService.dart`
- Search for `tristen-unfalsified-aliyah.ngrok-free.dev` and replace with your backend URL

### Platform Setup

**Android**:
1. Configure Android SDK in Android Studio
2. Install NDK 27.0.12077973
3. Create emulator or enable USB debugging on device

**iOS** (macOS only):
```bash
cd ios
pod install
cd ..
```
Configure signing in Xcode.

### Run

```bash
flutter devices                 # List devices
flutter run -d <device-id>     # Run on specific device
flutter run                     # Run with hot reload
```

## Development Workflow

```bash
git checkout -b feature/feature-name
# Make changes
flutter analyze
flutter test
git commit -m "feat: description"
git push origin feature/feature-name
```

Commit prefixes: `feat`, `fix`, `refactor`, `docs`, `style`, `test`

## Code Standards

Follow [Dart Style Guide](https://dart.dev/guides/language/effective-dart/style).

```bash
flutter format .                    # Format code
flutter analyze                      # Lint code
```

### Component Patterns

**StatefulWidget Page**:
```dart
class MyPage extends StatefulWidget {
  const MyPage({super.key});

  @override
  State<MyPage> createState() => _MyPageState();
}

class _MyPageState extends State<MyPage> {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Title')),
      body: Container(),
    );
  }
}
```

Register route in `main.dart`:
```dart
'/my-page': (context) => const MyPage(),
```

**Reusable Component**:
```dart
class MyComponent extends StatelessWidget {
  final String title;
  final VoidCallback onTap;

  const MyComponent({
    super.key,
    required this.title,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Text(title),
    );
  }
}
```

### State Management

Access global providers:
```dart
import 'package:provider/provider.dart';

final themeProvider = Provider.of<ThemeModeProvider>(context);
```

### API Integration

```dart
import 'package:http/http.dart' as http;

final response = await http.get(
  Uri.parse('$baseUrl/endpoint'),
  headers: {
    'Authorization': 'Bearer $token',
    'Content-Type': 'application/json',
  },
);

if (response.statusCode == 200) {
  final data = json.decode(response.body);
  // Handle response
}
```

## Testing

```dart
// test/widget_test.dart
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('Component test', (WidgetTester tester) async {
    await tester.pumpWidget(MaterialApp(
      home: Scaffold(body: MyComponent(title: 'Test')),
    ));

    expect(find.text('Test'), findsOneWidget);
  });
}
```

Run tests:
```bash
flutter test
flutter test path/to/test.dart
```

## Building

**Development**:
```bash
flutter build apk --debug        # Android
flutter build ios --debug        # iOS
```

**Release**:
```bash
flutter build apk --release      # Android APK
flutter build appbundle          # Android App Bundle
flutter build ios --release      # iOS
```

**Docker**:
```bash
docker build -t area-mobile .
docker create --name area-mobile-container area-mobile
docker cp area-mobile-container:/app-release.apk ./app-release.apk
docker rm area-mobile-container
```

## Common Tasks

### Add Service
1. Add icon to `lib/images/white_icon/`
2. Update `lib/utils/serviceConstants.dart` if needed

### Add OAuth Provider
1. Configure provider in backend
2. Add logo to `lib/images/white_icon/`
3. Update `authService.dart` if special handling required

### Modify Theme
Edit `lib/themes/theme.dart` (both `lightTheme` and `darkTheme`)

## Troubleshooting

**Build failures**:
```bash
flutter clean && flutter pub get
```

**iOS pod issues**:
```bash
cd ios
pod deintegrate
pod install --repo-update
cd ..
```

**Hot reload not working**: Press `R` for hot restart

**NDK issues**: Verify NDK 27.0.12077973 is installed

## Resources

- [Flutter Documentation](https://docs.flutter.dev/)
- [Dart Style Guide](https://dart.dev/guides/language/effective-dart/style)
- [Provider Package](https://pub.dev/packages/provider)
