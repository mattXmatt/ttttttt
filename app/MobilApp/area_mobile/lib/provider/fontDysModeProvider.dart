import 'package:flutter/material.dart';

class FontDysModeProvider extends ChangeNotifier {
  bool _isDyslexicFontActive = false;

  bool get isDyslexicFontActive => _isDyslexicFontActive;

  String? get currentFontFamily {
    return _isDyslexicFontActive ? 'OpenDyslexic' : null;
  }

  void toggleFont() {
    _isDyslexicFontActive = !_isDyslexicFontActive;
    notifyListeners();
  }
}