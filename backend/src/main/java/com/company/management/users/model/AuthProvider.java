package com.company.management.users.model;

/** How an account signs in. Legacy rows have no value stored and are treated as {@link #LOCAL}. */
public enum AuthProvider {
    /** Username/e-mail + password. */
    LOCAL,
    /** Created by Google sign-in; has no usable password. */
    GOOGLE
}
