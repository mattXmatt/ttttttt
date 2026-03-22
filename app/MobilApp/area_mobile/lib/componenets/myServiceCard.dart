import 'package:flutter/material.dart';

class MyserviceCard extends StatelessWidget {
  const MyserviceCard({
    super.key,
    required this.pathImageFile,
    required this.name,
    this.description = "",
    this.colorValue = 0x424242FF
  });

  final String pathImageFile;
  final String name;
  final String description;
  final int colorValue;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: () {
        Navigator.pushNamed(
          context,
          '/servicePages/communPage',
          arguments: {
            'pathImageFile': pathImageFile,
            'name': name,
            'description': description,
            'colorValue': colorValue,
          },
        );
      },
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 25),
        decoration: BoxDecoration(
          color: Color(colorValue),
          borderRadius: BorderRadius.circular(10),
          boxShadow: [
            BoxShadow(
              color: Theme.of(context).colorScheme.shadow,
              spreadRadius: 1,
              blurRadius: 5,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Center(
          child: Column(
            children: [
              Image.asset(
                pathImageFile,
                height: 50,
                width: 50,
              ),
      
              const SizedBox(height: 10),
      
              Text(
                name,
                style: const TextStyle(
                  color: Color.fromARGB(255, 255, 255, 255),
                  fontWeight: FontWeight.bold,
                  fontSize: 30,
                ),
              )
            ],
          ),
        )
      ),
    );
  }
}