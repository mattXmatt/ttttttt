import 'package:area_mobile/componenets/myServiceConnectButton.dart';
import 'package:flutter/material.dart';

class MyHeaderServicePage extends StatelessWidget {
  const MyHeaderServicePage({
    super.key,
    required this.pathImageFile,
    required this.name,
    this.description = "",
    this.colorValue = 0x424242FF,
  });

  final String pathImageFile;
  final String name;
  final String description;
  final int colorValue;
  
  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Color(colorValue),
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
                  
            Image.asset(
              pathImageFile,
              height: 100,
              width: 100,
            ),

            const SizedBox(height: 25,),

            Text(
              name,
              style: const TextStyle(
                color: Color.fromARGB(255, 255, 255, 255),
                fontWeight: FontWeight.bold,
                fontSize: 30,
              ),
            ),

            const SizedBox(height: 25,),

            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 30),
              child: Text(
                description,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  color: Color.fromARGB(255, 255, 255, 255),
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