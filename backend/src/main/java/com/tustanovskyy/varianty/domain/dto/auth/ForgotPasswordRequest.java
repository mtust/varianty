package com.tustanovskyy.varianty.domain.dto.auth;

import jakarta.validation.constraints.NotBlank;

/** Asks for a password reset code by email. {@code language} ("uk"/"en") picks the email's language. */
public record ForgotPasswordRequest(@NotBlank String email, String language) {
}
