package com.campusone.util;

import java.security.SecureRandom;

public final class PasswordGenerator {

    private static final String UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    private static final String LOWER = "abcdefghijkmnpqrstuvwxyz";
    private static final String DIGITS = "23456789";
    private static final String SYMBOLS = "!@#$%&*?";
    private static final SecureRandom RANDOM = new SecureRandom();

    private PasswordGenerator() {
    }

    public static String generateTemporaryPassword() {
        String all = UPPER + LOWER + DIGITS + SYMBOLS;
        StringBuilder sb = new StringBuilder(14);
        sb.append(UPPER.charAt(RANDOM.nextInt(UPPER.length())));
        sb.append(LOWER.charAt(RANDOM.nextInt(LOWER.length())));
        sb.append(DIGITS.charAt(RANDOM.nextInt(DIGITS.length())));
        sb.append(SYMBOLS.charAt(RANDOM.nextInt(SYMBOLS.length())));
        for (int i = 4; i < 14; i++) {
            sb.append(all.charAt(RANDOM.nextInt(all.length())));
        }
        // shuffle
        char[] chars = sb.toString().toCharArray();
        for (int i = chars.length - 1; i > 0; i--) {
            int j = RANDOM.nextInt(i + 1);
            char tmp = chars[i];
            chars[i] = chars[j];
            chars[j] = tmp;
        }
        return new String(chars);
    }

    /**
     * Institutional password format: sece + department code + admission year.
     * e.g. AIML / 2024 -> seceaiml2024
     */
    public static String institutionalPassword(String departmentCode, Integer year) {
        String code = departmentCode == null ? "" : departmentCode.toLowerCase(java.util.Locale.ROOT);
        String y = year != null ? String.valueOf(year) : String.valueOf(java.time.Year.now().getValue());
        return "sece" + code + y;
    }
}
