#!/usr/bin/env bash
echo "=================================================================="
echo "   Compiling and Launching Student Information Java Server...     "
echo "=================================================================="

mkdir -p bin
javac -d bin -sourcepath src src/models/*.java src/data/*.java src/controllers/*.java src/Main.java

if [ $? -ne 0 ]; then
    echo "[ERROR] Java compilation failed. Please ensure JDK is installed."
    exit 1
fi

echo "[SUCCESS] Starting Java Server on http://localhost:8080 ..."
java -cp bin Main
