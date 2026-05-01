cmake_minimum_required(VERSION 3.22.1)
project(emulador_libretro_bridge)

find_package(oboe REQUIRED CONFIG)

add_library(emulador_libretro_bridge SHARED emulador_libretro_bridge.cpp)

target_compile_features(emulador_libretro_bridge PRIVATE cxx_std_17)
target_compile_options(emulador_libretro_bridge PRIVATE -Wall -Wextra)

find_library(log-lib log)
find_library(android-lib android)

# Link against log, dl, android and oboe (via prefab)
target_link_libraries(emulador_libretro_bridge ${log-lib} dl ${android-lib} oboe::oboe)
