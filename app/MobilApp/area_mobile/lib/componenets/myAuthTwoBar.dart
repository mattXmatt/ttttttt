import 'package:flutter/material.dart';
import 'mySquareTile.dart';

class MyAuthTwoBar extends StatelessWidget {
  final void Function(String provider) onProviderTap;

  const MyAuthTwoBar({
    super.key,
    required this.onProviderTap,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        MySquareTile(
          imagePath: 'lib/images/google.png',
          onTapFunc: () => onProviderTap("google"),
        ),
        const SizedBox(width: 10),
        MySquareTile(
          imagePath: 'lib/images/github-mark.png',
          onTapFunc: () => onProviderTap("github"),
        ),
        const SizedBox(width: 10),
        MySquareTile(
          imagePath: 'lib/images/discord-icon.png',
          onTapFunc: () => onProviderTap("discord"),
        ),
        const SizedBox(width: 10),
        MySquareTile(
          imagePath: 'lib/images/microsoft_icon.png',
          onTapFunc: () => onProviderTap("google"),
        ),
        const SizedBox(width: 10),
        MySquareTile(
          imagePath: 'lib/images/twitch-icon.png',
          onTapFunc: () => onProviderTap("twitch"),
        ),
      ],
    );
  }
}
