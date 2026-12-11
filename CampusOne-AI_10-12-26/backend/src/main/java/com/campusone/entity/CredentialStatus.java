package com.campusone.entity;

public enum CredentialStatus {
    /** Encrypted initial password stored and viewable by Admin. */
    AVAILABLE,
    /** User changed their password; initial credential destroyed. */
    CHANGED,
    /** No secure initial credential (legacy account or never captured). */
    UNAVAILABLE
}
