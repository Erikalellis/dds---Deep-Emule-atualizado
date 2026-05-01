Place the phase-1 arm64 cores in this folder before release builds:

- libfceumm_libretro_android.so
- libsnes9x_libretro_android.so
- libgenesis_plus_gx_libretro_android.so

These files are loaded offline via System.loadLibrary first.
External dlopen loading remains available only as fallback/expansion.

