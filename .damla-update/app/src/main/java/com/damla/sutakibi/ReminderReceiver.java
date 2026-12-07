package com.damla.sutakibi;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public class ReminderReceiver extends BroadcastReceiver {
    private static final int REQUEST_ID = 8634;
    private static final String CHANNEL_ID = "water_reminders";

    @Override
    public void onReceive(Context context, Intent intent) {
        int hours = context.getSharedPreferences("damla-reminders", Context.MODE_PRIVATE).getInt("hours", 0);
        if (hours <= 0) return;
        createChannel(context);
        Intent openApp = new Intent(context, MainActivity.class);
        PendingIntent content = PendingIntent.getActivity(context, 0, openApp, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        android.app.Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new android.app.Notification.Builder(context, CHANNEL_ID)
                : new android.app.Notification.Builder(context);
        builder.setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle("Damla su molası")
                .setContentText("Bir bardak su içmek ister misin?")
                .setAutoCancel(true)
                .setContentIntent(content);
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        manager.notify((int) (System.currentTimeMillis() % Integer.MAX_VALUE), builder.build());
    }

    static void enable(Context context, int hours) {
        createChannel(context);
        context.getSharedPreferences("damla-reminders", Context.MODE_PRIVATE).edit().putInt("hours", hours).apply();
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pending = reminderIntent(context);
        manager.cancel(pending);
        long interval = Math.max(1, hours) * 60L * 60L * 1000L;
        manager.setInexactRepeating(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + interval, interval, pending);
    }

    static void cancel(Context context) {
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager != null) manager.cancel(reminderIntent(context));
    }

    static void restore(Context context) {
        int hours = context.getSharedPreferences("damla-reminders", Context.MODE_PRIVATE).getInt("hours", 0);
        if (hours > 0) enable(context, hours);
    }

    private static PendingIntent reminderIntent(Context context) {
        Intent intent = new Intent(context, ReminderReceiver.class);
        return PendingIntent.getBroadcast(context, REQUEST_ID, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void createChannel(Context context) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (manager.getNotificationChannel(CHANNEL_ID) == null) {
                manager.createNotificationChannel(new NotificationChannel(CHANNEL_ID, "Su hatırlatmaları", NotificationManager.IMPORTANCE_DEFAULT));
            }
        }
    }
}
