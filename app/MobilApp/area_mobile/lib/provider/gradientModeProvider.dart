import 'package:flutter/material.dart';

class GradientModeProvider extends ChangeNotifier {
  bool _isGradientActive = true;

  bool get isGradientActive => _isGradientActive;

  void toggleMode() {
    _isGradientActive = !_isGradientActive;
    notifyListeners();
  }
}