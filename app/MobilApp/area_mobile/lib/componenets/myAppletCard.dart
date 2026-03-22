import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../provider/gradientModeProvider.dart';

class MyAppletCard extends StatelessWidget {
  const MyAppletCard({
    super.key,
    required this.pathImageFileOne,
    this.pathImageFileTwo,
    required this.description,
    required this.colorValue,
    this.colorValue2,
    this.subtitle,
  });

  final String pathImageFileOne;
  final String? pathImageFileTwo;
  final String description;
  final int colorValue;
  final int? colorValue2;
  final String? subtitle;

  @override
  Widget build(BuildContext context) {

    final bool isGradientOn = context.watch<GradientModeProvider>().isGradientActive;
    final bool showGradient = isGradientOn && colorValue2 != null;

    return InkWell(
      onTap: () {
        Navigator.pushNamed(
          context,
          '/appletPages/communPage',
          arguments: {
            'pathImageFileOne': pathImageFileOne,
            'pathImageFileTwo': pathImageFileTwo,
            'name': description,
            'description': subtitle ?? description,
            'colorValue': colorValue,
            'colorValue2': colorValue2,
          },
        );
      },
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 25),
        decoration: BoxDecoration(
          gradient: showGradient
              ? LinearGradient(
                  colors: [Color(colorValue), Color(colorValue2!)],
                  begin: Alignment.topLeft,
                  end: const Alignment(1, 0.2),
                )
              : null,
        
          color: showGradient
              ? null
              : Color(colorValue),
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
              Padding(
                padding: const EdgeInsets.only(left: 20),
                child: Row(
                  children: [
                    const SizedBox(width: 10),
                      
                    Image.asset(
                      pathImageFileOne,
                      height: 40,
                      width: 40,
                    ),

                    if (pathImageFileTwo != null) ...[
                      const SizedBox(width: 20,),
                      Image.asset(
                        pathImageFileTwo!,
                        height: 40,
                        width: 40,
                      ),
                    ]
                  ]
                ),
              ),
      
              const SizedBox(height: 20),
      
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 25),
                child: Text(
                  description,
                  style: const TextStyle(
                    color: Color.fromARGB(255, 255, 255, 255),
                    fontWeight: FontWeight.bold,
                    fontSize: 21,
                  ),
                ),
              ),
              ],
            ),
          ),
        ),
    );
  }
}