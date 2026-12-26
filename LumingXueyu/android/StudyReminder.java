package cn.lumingxueyu.preview;

import android.app.*;
import android.content.*;
import java.time.ZonedDateTime;

public final class StudyReminder extends BroadcastReceiver {
    private static final String CHANNEL = "daily-study";
    private static final String ACTION = "cn.lumingxueyu.preview.DAILY";
    private static final int ID = 713;

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("study_reminder", Context.MODE_PRIVATE);
    }

    static int minute(Context c) {
        return prefs(c).getInt("minute", -1);
    }

    static boolean allowed(Context c) {
        NotificationManager manager = c.getSystemService(NotificationManager.class);
        NotificationChannel channel = manager.getNotificationChannel(CHANNEL);
        return manager.areNotificationsEnabled() &&
            (channel == null || channel.getImportance() != NotificationManager.IMPORTANCE_NONE);
    }

    static void configure(Context c, int minute) {
        if (!ReminderTime.valid(minute)) minute = -1;
        prefs(c).edit().putInt("minute", minute).apply();
        c.getSystemService(NotificationManager.class).cancel(ID);
        schedule(c);
    }

    static void schedule(Context c) {
        int minute = minute(c);
        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        Intent intent = new Intent(c, StudyReminder.class).setAction(ACTION);
        long time = ReminderTime.valid(minute) ? ReminderTime.next(ZonedDateTime.now(), minute)
            .toInstant().toEpochMilli() : 0;
        intent.putExtra("time", time).putExtra("minute", minute);
        PendingIntent alarm = PendingIntent.getBroadcast(c, ID, intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        alarms.cancel(alarm);
        prefs(c).edit().putLong("planned", time).apply();
        if (time > 0) alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, time, alarm);
    }

    @Override public void onReceive(Context c, Intent intent) {
        int selected = minute(c);
        if (!ReminderTime.valid(selected)) return;
        long time = intent.getLongExtra("time", 0);
        boolean due = ACTION.equals(intent.getAction()) && time == prefs(c).getLong("planned", 0)
            && ReminderTime.deliver(System.currentTimeMillis(), time, selected, intent.getIntExtra("minute", -1));
        schedule(c);
        if (!due || !allowed(c)) return;
        NotificationManager manager = c.getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel(CHANNEL, "每日学习提醒",
            NotificationManager.IMPORTANCE_DEFAULT));
        Intent open = new Intent(c, IslandActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        Notification notification = new Notification.Builder(c, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle("鹿鸣学语·体验 · 每日学习")
            .setContentText("今天和俊毅一起学一句英语吧。")
            .setContentIntent(PendingIntent.getActivity(c, ID, open, PendingIntent.FLAG_IMMUTABLE))
            .setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true).build();
        try { manager.notify(ID, notification); }
        catch (SecurityException denied) { configure(c, -1); }
    }
}
