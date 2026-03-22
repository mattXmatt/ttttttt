import 'package:area_mobile/pages/servicePages/elements/myHeaderServicePage.dart';
import 'package:flutter/material.dart';

class CommunServicepage extends StatefulWidget {
  const CommunServicepage({
    super.key,
    required this.pathImageFile,
    required this.name,
    this.description = "",
    this.colorValue = 0xFF4242FF,
  });

  final String pathImageFile;
  final String name;
  final String description;
  final int colorValue;

  @override
  State<CommunServicepage> createState() => _CommunServicepage();
}

class _CommunServicepage extends State<CommunServicepage> {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Theme.of(context).colorScheme.surface,
      body: SafeArea(
        child: SingleChildScrollView(
          child: Column(
            children: [
              MyHeaderServicePage(
                pathImageFile: widget.pathImageFile,
                name: widget.name,
                description: widget.description,
                colorValue: widget.colorValue,
              ),
            ],
          ),
        )
      ),
    );
  }
}