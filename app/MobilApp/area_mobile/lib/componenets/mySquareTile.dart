import 'package:flutter/material.dart';

class MySquareTile extends StatelessWidget {
  final String imagePath;
  final VoidCallback? onTapFunc;

  const MySquareTile({
    super.key,
    required this.imagePath,
    this.onTapFunc
  });

  @override
  Widget build(BuildContext context) {
    return IgnorePointer(
      ignoring: onTapFunc == null, 
      child: InkWell(
        onTap: onTapFunc,
        borderRadius: BorderRadius.circular(20),
        child: Container(
          padding: EdgeInsets.all(15),
          decoration: BoxDecoration(
            border: Border.all(color: Color.fromARGB(255, 255, 255, 255)),
            borderRadius: BorderRadius.circular(20),
            color: Color.fromARGB(255, 250, 250, 250),
          ),
          child: Image.asset(
            imagePath,
            height: 30,
            width: 30,
            color: onTapFunc == null ? const Color.fromARGB(255, 110, 110, 110) : null, 
          ),
        ),
      ),
    );
  }
}