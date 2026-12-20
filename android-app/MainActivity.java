package com.mynotes.nothing;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

/**
 * Keeps the web app inside the safe area on every Android phone:
 * status bar, camera notch / punch-hole, gesture bar, 3-button bar and the keyboard.
 * Works on Android 5 to 15 (Android 15 forces edge-to-edge, so we handle the insets ourselves).
 */
public class MainActivity extends BridgeActivity {
  private static final int BG = Color.parseColor("#0f1114");

  @Override
  public void onCreate(Bundle state) {
    super.onCreate(state);
    Window w = getWindow();
    WindowCompat.setDecorFitsSystemWindows(w, false);
    if (Build.VERSION.SDK_INT >= 28) {
      WindowManager.LayoutParams p = w.getAttributes();
      p.layoutInDisplayCutoutMode =
        WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      w.setAttributes(p);
    }
    w.setStatusBarColor(BG);
    w.setNavigationBarColor(BG);
    WindowInsetsControllerCompat c = WindowCompat.getInsetsController(w, w.getDecorView());
    c.setAppearanceLightStatusBars(false);      // light icons on the dark bar
    c.setAppearanceLightNavigationBars(false);

    final View root = findViewById(android.R.id.content);
    root.setBackgroundColor(BG);
    ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
      Insets i = insets.getInsets(
        WindowInsetsCompat.Type.systemBars()
          | WindowInsetsCompat.Type.displayCutout()
          | WindowInsetsCompat.Type.ime());
      v.setPadding(i.left, i.top, i.right, i.bottom);   // the page sits in the safe area; the keyboard pushes it up
      return WindowInsetsCompat.CONSUMED;
    });
  }
}
