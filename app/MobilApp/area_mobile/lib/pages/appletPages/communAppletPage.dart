import 'package:area_mobile/pages/appletPages/elements/myHeaderAppletPage.dart';
import 'package:flutter/material.dart';

class CommunAppletpage extends StatefulWidget {
  const CommunAppletpage({
    super.key,
    required this.pathImageFileOne,
    this.pathImageFileTwo,
    this.name,
    required this.description,
    this.colorValue = 0x424242FF,
    this.colorValue2,
  });

  final String pathImageFileOne;
  final String? pathImageFileTwo;
  final String? name;
  final String description;
  final int colorValue;
  final int? colorValue2;

  @override
  State<CommunAppletpage> createState() => _CommunAppletpage();
}

class _CommunAppletpage extends State<CommunAppletpage> {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Theme.of(context).colorScheme.surface,
      body: SafeArea(
        child: SingleChildScrollView(
          child: Column(
            children: [
              MyHeaderAppletPage(
                pathImageFileOne: widget.pathImageFileOne,
                pathImageFileTwo: widget.pathImageFileTwo,
                name: widget.name,
                description: widget.description,
                colorValue: widget.colorValue,
                colorValue2: widget.colorValue2,
              ),
            ],
          ),
        )
      ),
    );
  }
}