import 'package:area_mobile/componenets/myServiceConnectButton.dart';
import 'package:area_mobile/provider/gradientModeProvider.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

class MyHeaderAppletPage extends StatelessWidget {
  const MyHeaderAppletPage({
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
  Widget build(BuildContext context) {

    final bool isGradientOn = context.watch<GradientModeProvider>().isGradientActive;

    final bool showGradient = isGradientOn && colorValue2 != null;


    return Container(
      decoration: BoxDecoration(
        gradient: showGradient 
            ? LinearGradient(
              begin: Alignment.topLeft,
              end: const Alignment(1, 0.2),
              colors: [
                Color(colorValue),
                Color(colorValue2!),
              ],
            )
            : null,

        color: showGradient
            ? null
            : Color(colorValue),

        borderRadius: const BorderRadius.only(
          bottomLeft: Radius.circular(25),
          bottomRight: Radius.circular(25),
        ),
      ),

      child: Center(
        child: Column(
          children: [
                      
            const SizedBox(height: 20,),

            Align(
              alignment: Alignment.centerLeft,
              child: Padding(
                padding: const EdgeInsets.only(left: 10),
                child: IconButton(
                  icon: const Icon(Icons.arrow_back_ios_new),
                  onPressed: () {
                    Navigator.pop(context);
                  },
                  color: const Color.fromARGB(255, 255, 255, 255),
                  iconSize: 40,
                ),
              ),
            ),

            const SizedBox(height: 10,),
  
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Image.asset(
                  pathImageFileOne,
                  height: 75,
                  width: 75,
                ),
              
                if (pathImageFileTwo != null) ...[
                  const SizedBox(width: 30,),
                  Image.asset(
                    pathImageFileTwo!,
                    height: 75,
                    width: 75,
                  ),
                ]
              ],
            ),

            const SizedBox(height: 25,),

            if (name != null) ...[
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 30),
                child: Text(
                  name!,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    color: Color.fromARGB(255, 255, 255, 255),
                    fontWeight: FontWeight.bold,
                    fontSize: 22,
                  ),
                ),
              ),
              const SizedBox(height: 10),
            ],
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 30),
              child: Text(
                description,
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: Colors.white.withOpacity(0.85),
                  fontSize: 15,
                ),
              ),
            ),

            const SizedBox(height: 25,),

            MyServiceConnectionButton(
              onTap: () {print("test button connection service");},
              text: "Connecter",
            ),

            const SizedBox(height: 15),
          ],
        ),
      ),
    );
  }
}