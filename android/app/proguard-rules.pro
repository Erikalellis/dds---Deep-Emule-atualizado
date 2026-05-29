# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# react-native-reanimated
-keep class com.swmansion.reanimated.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }

# React Native 0.74+ New Arch / DevSupport / Hermes
-keep class com.facebook.react.devsupport.** { *; }
-keep class com.facebook.react.soloader.** { *; }
-keep class com.facebook.soloader.** { *; }
-keep class com.facebook.debug.** { *; }
-keep class com.facebook.react.common.build.** { *; }
-keep class com.facebook.react.bridge.NativeModule { *; }
-keep class com.facebook.react.bridge.ReactContext { *; }
-keep class com.facebook.react.uimanager.** { *; }
-keep class com.facebook.react.views.** { *; }
-keep class com.facebook.react.module.annotations.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.hermes.reactexecutor.** { *; }
-keep class com.facebook.jni.** { *; }
-keep class com.facebook.react.fabric.** { *; }
-keep class com.facebook.react.bridgeless.** { *; }

# NativeWind / CSS Interop
-keep class nativewind.** { *; }
-keep class com.nativewind.** { *; }
-keep class reactnativecssinterop.** { *; }
-keep class com.reactnativecssinterop.** { *; }
-keep class com.facebook.react.uimanager.ViewManagerPropertyUpdater { *; }
-keep class * extends com.facebook.react.uimanager.ViewManager { *; }
-keep class * extends com.facebook.react.uimanager.ReactShadowNode { *; }

# Firebase / Google Play Services
-keep class com.google.firebase.** { *; }
-keep class com.google.android.gms.** { *; }

# Deep Emule - JNI and Native Modules
-keep class com.deepdarkness.deepemule.** { *; }
-keepclassmembers class com.deepdarkness.deepemule.EmuladorLibretroNative {
    native <methods>;
}

# Oboe Audio
-keep class com.google.oboe.** { *; }

# Add any project specific keep options here:
