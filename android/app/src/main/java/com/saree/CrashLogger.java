package com.saree;

import android.app.Application;
import android.util.Log;

/** Installs a lightweight uncaught-exception logger for native crashes. */
public final class CrashLogger {
    private static final String TAG = "SareeCrash";
    private static boolean installed = false;

    private CrashLogger() { }

    public static synchronized void install(Application application) {
        if (installed || application == null) return;
        installed = true;
        final Thread.UncaughtExceptionHandler previous = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((thread, error) -> {
            Log.e(TAG, "Uncaught exception on " + thread.getName(), error);
            if (previous != null) previous.uncaughtException(thread, error);
        });
    }
}
