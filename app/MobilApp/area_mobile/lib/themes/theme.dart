import 'package:flutter/material.dart';

class NoTransitionsBuilder extends PageTransitionsBuilder {
  const NoTransitionsBuilder();

  @override
  Widget buildTransitions<T>(
    PageRoute<T> route,
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
    Widget child,
  ) {
    return child;
  }
}

@immutable
class MyCustomColors extends ThemeExtension<MyCustomColors> {
  const MyCustomColors({
    required this.primary,
    required this.secondary,
    required this.itemSelected,
    required this.itemUnselected
  });

  final Color? primary;
  final Color? secondary;
  final Color? itemSelected;
  final Color? itemUnselected;

  @override
  MyCustomColors copyWith({
    Color? primary,
    Color? secondary,
    Color? itemSelected,
    Color? itemUnselected,
  }) {
    return MyCustomColors(
      primary: primary ?? this.primary,
      secondary: secondary ?? this.secondary,
      itemSelected: itemSelected ?? this.itemSelected,
      itemUnselected: itemUnselected ?? this.itemUnselected,
    );
  }

  @override
  MyCustomColors lerp(ThemeExtension<MyCustomColors>? other, double t) {
    if (other is! MyCustomColors) {
      return this;
    }
    return MyCustomColors(
      primary: Color.lerp(primary, other.primary, t),
      secondary: Color.lerp(secondary, other.secondary, t),
      itemSelected: Color.lerp(itemSelected, other.itemSelected, t),
      itemUnselected: Color.lerp(itemUnselected, other.itemUnselected, t)
    );
  }
}

ThemeData lightMode = ThemeData(
  brightness: Brightness.light,
  colorScheme: const ColorScheme.light(
    surface: Color.fromARGB(255, 240, 240, 240),
    primary: Color.fromARGB(255, 255, 255, 255),
    secondary: Color.fromARGB(255, 0, 0, 0),
    shadow: Color.fromARGB(255, 175, 175, 175),
  ),
  extensions: const <ThemeExtension<dynamic>>[
    MyCustomColors(
      primary: Color.fromARGB(255, 200, 200, 200),
      secondary: Color.fromARGB(255, 210, 210, 210),
      itemSelected: Colors.black,
      itemUnselected: Colors.black54,
    ),
  ],
  pageTransitionsTheme: const PageTransitionsTheme(
    builders: {
      TargetPlatform.android: NoTransitionsBuilder(),
    },
  ),
);

ThemeData darkMode = ThemeData(
  brightness: Brightness.dark,
  colorScheme: const ColorScheme.dark(
    surface: Color.fromARGB(255, 35, 35, 35),
    primary: Color.fromARGB(255, 0, 0, 0),
    secondary: Color.fromARGB(255, 255, 255, 255),
    shadow: Color.fromARGB(255, 10, 10, 10),
  ),
  extensions: const <ThemeExtension<dynamic>>[
    MyCustomColors(
      primary: Color.fromARGB(255, 20, 20, 20),
      secondary: Color.fromARGB(255, 25, 25, 25),
      itemSelected: Colors.white,
      itemUnselected: Colors.white54,
    ),
  ],
  pageTransitionsTheme: const PageTransitionsTheme(
    builders: {
      TargetPlatform.android: NoTransitionsBuilder(),
    },
  ),
);