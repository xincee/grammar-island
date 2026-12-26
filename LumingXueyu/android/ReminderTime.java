package cn.lumingxueyu.preview;

import java.time.ZonedDateTime;

final class ReminderTime {
    static boolean valid(int minute) {
        return minute >= 0 && minute < 1440;
    }

    static ZonedDateTime next(ZonedDateTime now, int minute) {
        if (!valid(minute)) throw new IllegalArgumentException("invalid minute");
        ZonedDateTime target = now.toLocalDate().atTime(minute / 60, minute % 60).atZone(now.getZone());
        if (target.isAfter(now)) return target;
        return now.toLocalDate().plusDays(1).atTime(minute / 60, minute % 60).atZone(now.getZone());
    }

    static boolean deliver(long now, long planned, int minute, int scheduledMinute) {
        return valid(minute) && minute == scheduledMinute && planned > 0 &&
            now >= planned && now - planned < 3600000L;
    }
}
